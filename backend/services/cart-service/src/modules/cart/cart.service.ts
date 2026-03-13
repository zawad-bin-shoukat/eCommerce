import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';
import { AddToCartDto, UpdateCartItemDto } from './dto/cart.dto';

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);
  private readonly productServiceUrl: string;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private httpService: HttpService,
  ) {
    this.productServiceUrl = this.configService.get(
      'PRODUCT_SERVICE_URL',
      'http://localhost:3003',
    );
  }

  async getCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);

    const items = await this.prisma.cartItem.findMany({
      where: { cartId: cart.id },
      orderBy: { createdAt: 'desc' },
    });

    const subtotal = items.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );

    return {
      id: cart.id,
      userId: cart.userId,
      items,
      itemCount: items.length,
      subtotal: Number(subtotal.toFixed(2)),
    };
  }

  async addItem(userId: string, dto: AddToCartDto) {
    const cart = await this.getOrCreateCart(userId);

    // Validate product and get price from Product Service
    const product = await this.validateAndGetProduct(dto.productId, dto.variantId, dto.quantity);

    // Check if item already exists in cart
    const existingItem = await this.prisma.cartItem.findFirst({
      where: {
        cartId: cart.id,
        productId: dto.productId,
        variantId: dto.variantId || null,
      },
    });

    if (existingItem) {
      // Update quantity
      return this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: existingItem.quantity + dto.quantity,
          price: product.price,
        },
      });
    }

    return this.prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: dto.productId,
        variantId: dto.variantId,
        quantity: dto.quantity,
        price: product.price,
      },
    });
  }

  async updateItem(userId: string, itemId: string, dto: UpdateCartItemDto) {
    const cart = await this.getOrCreateCart(userId);

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });

    if (!item) throw new NotFoundException('Cart item not found');

    if (dto.quantity === 0) {
      await this.prisma.cartItem.delete({ where: { id: itemId } });
      return { message: 'Item removed from cart' };
    }

    // Validate stock for new quantity
    await this.validateAndGetProduct(item.productId, item.variantId, dto.quantity);

    return this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: dto.quantity },
    });
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreateCart(userId);

    const item = await this.prisma.cartItem.findFirst({
      where: { id: itemId, cartId: cart.id },
    });

    if (!item) throw new NotFoundException('Cart item not found');

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return { message: 'Item removed from cart' };
  }

  async clearCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);

    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return { message: 'Cart cleared' };
  }

  async getCartForOrder(userId: string) {
    // Returns cart with full product details for order creation
    const cart = await this.getCart(userId);
    return cart;
  }

  private async getOrCreateCart(userId: string) {
    let cart = await this.prisma.cart.findUnique({ where: { userId } });
    if (!cart) {
      cart = await this.prisma.cart.create({ data: { userId } });
    }
    return cart;
  }

  private async validateAndGetProduct(
    productId: string,
    variantId: string | null | undefined,
    quantity: number,
  ): Promise<{ price: number }> {
    try {
      // Check stock availability via Product Service
      const stockUrl = `${this.productServiceUrl}/products/${productId}/stock`;
      const params: any = { quantity };
      if (variantId) params.variantId = variantId;

      const { data: stockInfo } = await firstValueFrom(
        this.httpService.get(stockUrl, { params }),
      );

      if (!stockInfo.inStock) {
        throw new BadRequestException(
          `Insufficient stock. Only ${stockInfo.available} available.`,
        );
      }

      // Get product info for price
      const { data: product } = await firstValueFrom(
        this.httpService.get(`${this.productServiceUrl}/products/${productId}`),
      );

      // If variant specified, get variant price
      if (variantId && product.variants) {
        const variant = product.variants.find((v: any) => v.id === variantId);
        if (variant) return { price: Number(variant.price) };
      }

      return { price: Number(product.price) };
    } catch (error: any) {
      if (error instanceof BadRequestException) throw error;
      this.logger.error(`Failed to validate product: ${error.message}`);
      throw new BadRequestException('Failed to validate product availability');
    }
  }
}
