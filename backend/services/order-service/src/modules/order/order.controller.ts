import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Headers,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Orders')
@Controller('orders')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create order from current cart' })
  async createOrder(
    @Req() req: any,
    @Headers('authorization') authHeader: string,
    @Body() dto: CreateOrderDto,
  ) {
    const token = authHeader?.replace('Bearer ', '');
    return this.orderService.createOrder(req.user.sub, req.user.email, dto, token);
  }

  @Get()
  @ApiOperation({ summary: 'Get my orders' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  getOrders(
    @Req() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.orderService.getOrders(req.user.sub, page, limit);
  }

  @Get('all')
  @ApiOperation({ summary: 'Get all orders (Admin)' })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'limit', required: false })
  @ApiQuery({ name: 'status', required: false })
  getAllOrders(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    return this.orderService.getAllOrders(page, limit, status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  getOrder(@Req() req: any, @Param('id') id: string) {
    return this.orderService.getOrderById(id, req.user.sub);
  }

  @Put(':id/status')
  @ApiOperation({ summary: 'Update order status (Admin)' })
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
    return this.orderService.updateOrderStatus(id, dto);
  }

  @Post(':id/cancel')
  @ApiOperation({ summary: 'Cancel an order' })
  cancelOrder(@Req() req: any, @Param('id') id: string) {
    return this.orderService.cancelOrder(id, req.user.sub);
  }
}
