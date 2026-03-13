import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from '../../prisma/prisma.service';
import { RabbitmqService } from '../../rabbitmq/rabbitmq.service';
import { CreateOrderDto, UpdateOrderStatusDto } from './dto/order.dto';

const VALID_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PAID', 'CANCELLED'],
  PAID: ['SHIPPED', 'REFUNDED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

@Injectable()
export class OrderService implements OnModuleInit {
  private readonly logger = new Logger(OrderService.name);
  private readonly cartServiceUrl: string;
  private readonly productServiceUrl: string;

  constructor(
    private prisma: PrismaService,
    private rabbitmq: RabbitmqService,
    private configService: ConfigService,
    private httpService: HttpService,
  ) {
    this.cartServiceUrl = this.configService.get('CART_SERVICE_URL', 'http://localhost:3004');
    this.productServiceUrl = this.configService.get('PRODUCT_SERVICE_URL', 'http://localhost:3003');
  }

  async onModuleInit() {
    // Subscribe to payment events
    await this.rabbitmq.subscribe(
      'order.payment.confirmed',
      'payment.confirmed',
      async (msg) => {
        this.logger.log(`Payment confirmed for order: ${msg.orderId}`);
        await this.handlePaymentConfirmed(msg.orderId, msg.paymentIntentId);
      },
    );

    await this.rabbitmq.subscribe(
      'order.payment.failed',
      'payment.failed',
      async (msg) => {
        this.logger.log(`Payment failed for order: ${msg.orderId}`);
        await this.handlePaymentFailed(msg.orderId);
      },
    );
  }

  async createOrder(userId: string, userEmail: string, dto: CreateOrderDto, authToken: string) {
    // 1. Get cart from Cart Service
    let cartData: any;
    try {
      const { data } = await firstValueFrom(
        this.httpService.get(`${this.cartServiceUrl}/cart`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      );
      cartData = data;
    } catch (error) {
      throw new BadRequestException('Failed to fetch cart');
    }

    if (!cartData.items || cartData.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    // 2. Calculate totals
    const subtotal = cartData.subtotal;
    const tax = Number((subtotal * 0.08).toFixed(2)); // 8% tax
    const shippingCost = subtotal >= 100 ? 0 : 9.99; // Free shipping over $100
    const total = Number((subtotal + tax + shippingCost).toFixed(2));

    // 3. Create order with items
    const order = await this.prisma.order.create({
      data: {
        userId,
        subtotal,
        tax,
        shippingCost,
        total,
        shippingAddressJson: dto.shippingAddress,
        billingAddressJson: dto.billingAddress,
        notes: dto.notes,
        items: {
          create: cartData.items.map((item: any) => ({
            productId: item.productId,
            variantId: item.variantId,
            name: item.productId, // In production, fetch product name
            sku: item.productId, // In production, fetch product sku
            price: item.price,
            quantity: item.quantity,
          })),
        },
        statusLogs: {
          create: {
            toStatus: 'PENDING',
            note: 'Order created',
          },
        },
      },
      include: {
        items: true,
        statusLogs: true,
      },
    });

    // 4. Clear cart after order creation
    try {
      await firstValueFrom(
        this.httpService.delete(`${this.cartServiceUrl}/cart`, {
          headers: { Authorization: `Bearer ${authToken}` },
        }),
      );
    } catch (error) {
      this.logger.warn('Failed to clear cart after order creation');
    }

    // 5. Publish order.created event
    await this.rabbitmq.publish('order.created', {
      orderId: order.id,
      userId,
      userEmail,
      total: order.total,
      items: order.items,
      createdAt: order.createdAt,
    });

    return order;
  }

  async getOrders(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: true,
          _count: { select: { items: true } },
        },
      }),
      this.prisma.order.count({ where: { userId } }),
    ]);

    return {
      data: orders,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getOrderById(orderId: string, userId?: string) {
    const where: any = { id: orderId };
    if (userId) where.userId = userId;

    const order = await this.prisma.order.findFirst({
      where,
      include: {
        items: true,
        statusLogs: { orderBy: { createdAt: 'desc' } },
        transactions: true,
      },
    });

    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async updateOrderStatus(orderId: string, dto: UpdateOrderStatusDto) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    const validTransitions = VALID_TRANSITIONS[order.status];
    if (!validTransitions || !validTransitions.includes(dto.status)) {
      throw new BadRequestException(
        `Cannot transition from ${order.status} to ${dto.status}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: dto.status as any,
        statusLogs: {
          create: {
            fromStatus: order.status,
            toStatus: dto.status as any,
            note: dto.note,
          },
        },
      },
      include: { items: true, statusLogs: true },
    });

    // Publish status change event
    await this.rabbitmq.publish('order.status.changed', {
      orderId,
      fromStatus: order.status,
      toStatus: dto.status,
      userId: order.userId,
    });

    return updated;
  }

  async cancelOrder(orderId: string, userId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw new BadRequestException('Order cannot be cancelled at this stage');
    }

    return this.updateOrderStatus(orderId, {
      status: 'CANCELLED',
      note: 'Cancelled by user',
    });
  }

  // ─── All Orders (Admin) ───

  async getAllOrders(page = 1, limit = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where: any = {};
    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  // ─── Event Handlers ───

  private async handlePaymentConfirmed(orderId: string, paymentIntentId: string) {
    try {
      await this.prisma.order.update({
        where: { id: orderId },
        data: {
          status: 'PAID',
          statusLogs: {
            create: {
              fromStatus: 'CONFIRMED',
              toStatus: 'PAID',
              note: `Payment confirmed: ${paymentIntentId}`,
            },
          },
          transactions: {
            create: {
              paymentIntentId,
              amount: (await this.prisma.order.findUnique({ where: { id: orderId } }))!.total,
              status: 'COMPLETED',
            },
          },
        },
      });
    } catch (error) {
      this.logger.error(`Failed to handle payment confirmation for order ${orderId}`, error);
    }
  }

  private async handlePaymentFailed(orderId: string) {
    try {
      await this.prisma.order.update({
        where: { id: orderId },
        data: {
          statusLogs: {
            create: {
              fromStatus: 'CONFIRMED',
              toStatus: 'PENDING',
              note: 'Payment failed - reverting to pending',
            },
          },
        },
      });
    } catch (error) {
      this.logger.error(`Failed to handle payment failure for order ${orderId}`, error);
    }
  }
}
