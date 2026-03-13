import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../../prisma/prisma.service';
import { RabbitmqService } from '../../rabbitmq/rabbitmq.service';
import { CreatePaymentIntentDto, ConfirmPaymentDto } from './dto/payment.dto';

@Injectable()
export class PaymentService implements OnModuleInit {
  private readonly logger = new Logger(PaymentService.name);
  private stripe: Stripe;

  constructor(
    private prisma: PrismaService,
    private rabbitmq: RabbitmqService,
    private configService: ConfigService,
  ) {
    const stripeKey = this.configService.get<string>('STRIPE_SECRET_KEY', '');
    this.stripe = new Stripe(stripeKey, { apiVersion: '2023-10-16' });
  }

  async onModuleInit() {
    await this.rabbitmq.subscribe(
      'payment.order.created',
      'order.created',
      async (msg) => {
        this.logger.log(`New order created, preparing payment: ${msg.orderId}`);
      },
    );
  }

  // ─── Create Payment Intent ───

  async createPaymentIntent(userId: string, dto: CreatePaymentIntentDto) {
    // Idempotency check
    if (dto.idempotencyKey) {
      const existing = await this.prisma.payment.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
      });
      if (existing) {
        this.logger.log(`Idempotent request: returning existing payment ${existing.id}`);
        return existing;
      }
    }

    const currency = dto.currency || 'usd';
    // Stripe expects amount in smallest unit (cents for USD)
    const amountInCents = Math.round(dto.amount * 100);

    let intent: Stripe.PaymentIntent;
    try {
      intent = await this.stripe.paymentIntents.create({
        amount: amountInCents,
        currency,
        metadata: { orderId: dto.orderId, userId },
        automatic_payment_methods: { enabled: true },
      });
    } catch (err: any) {
      this.logger.error(`Stripe PaymentIntent creation failed: ${err.message}`);
      throw new BadRequestException(`Payment provider error: ${err.message}`);
    }

    const payment = await this.prisma.payment.create({
      data: {
        orderId: dto.orderId,
        userId,
        paymentIntentId: intent.id,
        amount: dto.amount,
        currency,
        status: 'PROCESSING',
        idempotencyKey: dto.idempotencyKey,
        metadata: { clientSecret: intent.client_secret },
      },
    });

    return {
      ...payment,
      clientSecret: intent.client_secret,
    };
  }

  // ─── Confirm Payment (called after Stripe.js confirms on frontend) ───

  async confirmPayment(dto: ConfirmPaymentDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { paymentIntentId: dto.paymentIntentId },
    });

    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status === 'COMPLETED') {
      throw new ConflictException('Payment already confirmed');
    }

    // Retrieve from Stripe to verify actual status
    let intent: Stripe.PaymentIntent;
    try {
      intent = await this.stripe.paymentIntents.retrieve(dto.paymentIntentId);
    } catch (err: any) {
      throw new BadRequestException(`Stripe error: ${err.message}`);
    }

    if (intent.status === 'succeeded') {
      const updated = await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'COMPLETED' },
      });

      await this.rabbitmq.publish('payment.confirmed', {
        paymentId: payment.id,
        orderId: payment.orderId,
        userId: payment.userId,
        amount: payment.amount,
        paymentIntentId: dto.paymentIntentId,
      });

      return updated;
    } else {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED' },
      });

      await this.rabbitmq.publish('payment.failed', {
        paymentId: payment.id,
        orderId: payment.orderId,
        userId: payment.userId,
        reason: `Payment intent status: ${intent.status}`,
      });

      throw new BadRequestException(`Payment not completed. Status: ${intent.status}`);
    }
  }

  // ─── Refund ───

  async refundPayment(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'COMPLETED') {
      throw new BadRequestException('Can only refund completed payments');
    }

    try {
      await this.stripe.refunds.create({
        payment_intent: payment.paymentIntentId!,
      });
    } catch (err: any) {
      throw new BadRequestException(`Stripe refund error: ${err.message}`);
    }

    const updated = await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: 'REFUNDED' },
    });

    await this.rabbitmq.publish('payment.refunded', {
      paymentId: payment.id,
      orderId: payment.orderId,
      userId: payment.userId,
      amount: payment.amount,
    });

    return updated;
  }

  async getPaymentsByOrder(orderId: string) {
    return this.prisma.payment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getPaymentsByUser(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { userId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.payment.count({ where: { userId } }),
    ]);
    return { data: payments, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  // ─── Stripe Webhook (signature-verified) ───

  async handleStripeWebhook(rawBody: Buffer, signature: string) {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET', '');
    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    } catch (err: any) {
      this.logger.error(`Webhook signature verification failed: ${err.message}`);
      throw new BadRequestException(`Webhook error: ${err.message}`);
    }

    return this.handleWebhook('stripe', event.type, event.id, event.data.object);
  }

  async handleWebhook(provider: string, eventType: string, eventId: string, payload: any) {
    const existing = await this.prisma.webhookEvent.findUnique({ where: { eventId } });
    if (existing) {
      this.logger.log(`Duplicate webhook event: ${eventId}`);
      return { received: true, duplicate: true };
    }

    await this.prisma.webhookEvent.create({
      data: { provider, eventType, eventId, payload },
    });

    switch (eventType) {
      case 'payment_intent.succeeded':
        const piSucceeded = payload as Stripe.PaymentIntent;
        if (piSucceeded.id) {
          try {
            await this.confirmPayment({ paymentIntentId: piSucceeded.id });
          } catch (e) {
            // May already be confirmed via frontend — log and continue
            this.logger.warn(`Webhook confirm skipped: ${(e as any).message}`);
          }
        }
        break;
      case 'payment_intent.payment_failed':
        this.logger.warn(`Payment failed via webhook: ${eventId}`);
        break;
    }

    await this.prisma.webhookEvent.update({
      where: { eventId },
      data: { processedAt: new Date() },
    });

    return { received: true };
  }
}
