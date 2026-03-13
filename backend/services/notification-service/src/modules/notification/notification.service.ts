import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { RabbitmqService } from '../../rabbitmq/rabbitmq.service';
import { EmailService } from './email.service';

@Injectable()
export class NotificationService implements OnModuleInit {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private rabbitmq: RabbitmqService,
    private emailService: EmailService,
  ) {}

  async onModuleInit() {
    // Subscribe to order events
    await this.rabbitmq.subscribe(
      'notification.order.created',
      'order.created',
      async (msg) => {
        this.logger.log(`Order created notification: ${msg.orderId}`);
        const recipientEmail = msg.userEmail || msg.email;
        if (!recipientEmail) {
          this.logger.warn(`No email for order ${msg.orderId} — skipping notification`);
          return;
        }
        await this.emailService.sendEmail({
          to: recipientEmail,
          subject: `Order Confirmation #${msg.orderId.substring(0, 8)}`,
          template: 'order-created',
          context: {
            orderId: msg.orderId.substring(0, 8),
            total: Number(msg.total).toFixed(2),
            itemCount: msg.items?.length || 0,
          },
        });
      },
    );

    // Subscribe to payment events
    await this.rabbitmq.subscribe(
      'notification.payment.confirmed',
      'payment.confirmed',
      async (msg) => {
        this.logger.log(`Payment confirmed notification: ${msg.orderId}`);
        await this.emailService.sendEmail({
          to: 'customer@example.com',
          subject: `Payment Confirmed for Order #${msg.orderId.substring(0, 8)}`,
          template: 'payment-confirmed',
          context: {
            orderId: msg.orderId.substring(0, 8),
            amount: msg.amount,
          },
        });
      },
    );

    // Subscribe to order status changes
    await this.rabbitmq.subscribe(
      'notification.order.status',
      'order.status.changed',
      async (msg) => {
        this.logger.log(`Order status changed: ${msg.orderId} -> ${msg.toStatus}`);

        const templateMap: Record<string, string> = {
          SHIPPED: 'order-shipped',
          DELIVERED: 'order-delivered',
        };

        const template = templateMap[msg.toStatus];
        if (template) {
          await this.emailService.sendEmail({
            to: 'customer@example.com',
            subject: `Order #${msg.orderId.substring(0, 8)} - ${msg.toStatus}`,
            template,
            context: { orderId: msg.orderId.substring(0, 8) },
          });
        }
      },
    );

    // Subscribe to payment refund events
    await this.rabbitmq.subscribe(
      'notification.payment.refunded',
      'payment.refunded',
      async (msg) => {
        this.logger.log(`Payment refund notification: ${msg.orderId}`);
      },
    );

    this.logger.log('Notification service event listeners initialized');
  }
}
