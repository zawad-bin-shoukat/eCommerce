import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import * as bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { PrismaService } from "../../prisma/prisma.service";
import { RedisService } from "../../redis/redis.service";
import { RegisterDto, LoginDto, AuthResponseDto } from "./dto/auth.dto";

@Injectable()
export class AuthService {
  private readonly BCRYPT_ROUNDS = 12;
  private readonly ACCESS_TOKEN_TTL: string;
  private readonly REFRESH_TOKEN_TTL: string;
  private readonly BLACKLIST_PREFIX = "bl:";

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private redisService: RedisService,
  ) {
    this.ACCESS_TOKEN_TTL = this.configService.get("JWT_ACCESS_EXPIRY", "15m");
    this.REFRESH_TOKEN_TTL = this.configService.get("JWT_REFRESH_EXPIRY", "7d");
  }

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException("Email already registered");
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, this.BCRYPT_ROUNDS);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
      },
    });

    // Generate tokens
    return this.generateTokenPair(user.id, user.email, user.role);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException("Invalid credentials");
    }

    return this.generateTokenPair(user.id, user.email, user.role);
  }

  async refreshTokens(refreshToken: string): Promise<AuthResponseDto> {
    // Find the refresh token in DB
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!storedToken) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    // Check if revoked (potential token reuse attack)
    if (storedToken.revokedAt) {
      // Revoke all tokens for this user (security: token reuse detected)
      await this.prisma.refreshToken.updateMany({
        where: { userId: storedToken.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new ForbiddenException(
        "Token reuse detected. All sessions revoked.",
      );
    }

    // Check expiry
    if (storedToken.expiresAt < new Date()) {
      throw new UnauthorizedException("Refresh token expired");
    }

    // Rotate: revoke old token, issue new pair
    const newTokens = await this.generateTokenPair(
      storedToken.user.id,
      storedToken.user.email,
      storedToken.user.role,
    );

    // Mark old refresh token as revoked and replaced
    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: {
        revokedAt: new Date(),
        replacedByToken: newTokens.refreshToken,
      },
    });

    return newTokens;
  }

  async logout(accessToken: string, refreshToken?: string): Promise<void> {
    // Blacklist access token in Redis
    try {
      const decoded = this.jwtService.verify(accessToken, {
        secret: this.configService.get("JWT_ACCESS_SECRET"),
      });
      const ttl = decoded.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await this.redisService.set(
          `${this.BLACKLIST_PREFIX}${accessToken}`,
          "1",
          ttl,
        );
      }
    } catch {
      // Token might already be expired, that's fine
    }

    // Revoke refresh token in DB
    if (refreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: { token: refreshToken, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    return this.redisService.exists(`${this.BLACKLIST_PREFIX}${token}`);
  }

  async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, isActive: true },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException("User not found or inactive");
    }

    return user;
  }

  private async generateTokenPair(
    userId: string,
    email: string,
    role: string,
  ): Promise<AuthResponseDto> {
    const payload = { sub: userId, email, role };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get("JWT_ACCESS_SECRET"),
      expiresIn: this.ACCESS_TOKEN_TTL,
    });

    const refreshTokenValue = uuidv4();
    const refreshExpiresAt = new Date();
    refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7); // 7 days

    // Store refresh token in DB
    await this.prisma.refreshToken.create({
      data: {
        token: refreshTokenValue,
        userId,
        expiresAt: refreshExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenValue,
      user: { id: userId, email, role },
    };
  }
}
