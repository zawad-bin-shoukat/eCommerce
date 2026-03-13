import {
  Controller,
  Get,
  Put,
  Post,
  Delete,
  Patch,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { UserService } from './user.service';
import { CreateProfileDto, UpdateProfileDto, CreateAddressDto, UpdateAddressDto } from './dto/user.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Users')
@Controller('users')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UserController {
  constructor(private readonly userService: UserService) {}

  // ─── Profile ───

  @Get('profile')
  @ApiOperation({ summary: 'Get current user profile' })
  async getProfile(@Req() req: any) {
    return this.userService.getProfile(req.user.sub);
  }

  @Put('profile')
  @ApiOperation({ summary: 'Update current user profile' })
  async updateProfile(@Req() req: any, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(req.user.sub, dto);
  }

  // ─── Addresses ───

  @Get('addresses')
  @ApiOperation({ summary: 'Get all addresses' })
  async getAddresses(@Req() req: any) {
    return this.userService.getAddresses(req.user.sub);
  }

  @Post('addresses')
  @ApiOperation({ summary: 'Add a new address' })
  async addAddress(@Req() req: any, @Body() dto: CreateAddressDto) {
    return this.userService.addAddress(req.user.sub, dto);
  }

  @Put('addresses/:id')
  @ApiOperation({ summary: 'Update an address' })
  async updateAddress(
    @Req() req: any,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.userService.updateAddress(req.user.sub, id, dto);
  }

  @Delete('addresses/:id')
  @ApiOperation({ summary: 'Delete an address' })
  async deleteAddress(@Req() req: any, @Param('id') id: string) {
    return this.userService.deleteAddress(req.user.sub, id);
  }

  @Patch('addresses/:id/default')
  @ApiOperation({ summary: 'Set an address as default' })
  async setDefaultAddress(@Req() req: any, @Param('id') id: string) {
    return this.userService.setDefaultAddress(req.user.sub, id);
  }
}
