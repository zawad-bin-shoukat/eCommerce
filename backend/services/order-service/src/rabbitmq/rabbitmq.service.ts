import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqp-connection-manager';
import { ChannelWrapper } from 'amqp-connection-manager';
import { Channel, ConsumeMessage } from 'amqplib';

@Injectable()
export class RabbitmqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitmqService.name);
  private connection: amqp.AmqpConnectionManager;
  private channel: ChannelWrapper;
  private readonly exchange = 'ecommerce.events';

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const url = this.configService.get('RABBITMQ_URL', 'amqp://localhost:5672');
    this.connection = amqp.connect([url]);

    this.connection.on('connect', () => this.logger.log('RabbitMQ connected'));
    this.connection.on('disconnect', (err) => this.logger.warn('RabbitMQ disconnected', err));

    this.channel = this.connection.createChannel({
      setup: async (channel: Channel) => {
        await channel.assertExchange(this.exchange, 'topic', { durable: true });
      },
    });
  }

  async publish(routingKey: string, message: any): Promise<void> {
    try {
      await this.channel.publish(
        this.exchange,
        routingKey,
        Buffer.from(JSON.stringify(message)),
        { persistent: true, contentType: 'application/json' },
      );
      this.logger.log(`Published: ${routingKey}`);
    } catch (error) {
      this.logger.error(`Failed to publish ${routingKey}`, error);
      throw error;
    }
  }

  async subscribe(
    queueName: string,
    routingKey: string,
    handler: (msg: any) => Promise<void>,
  ): Promise<void> {
    await this.channel.addSetup(async (channel: Channel) => {
      const queue = await channel.assertQueue(queueName, { durable: true });
      await channel.bindQueue(queue.queue, this.exchange, routingKey);

      await channel.consume(queue.queue, async (msg: ConsumeMessage | null) => {
        if (!msg) return;

        try {
          const content = JSON.parse(msg.content.toString());
          await handler(content);
          channel.ack(msg);
        } catch (error) {
          this.logger.error(`Error processing message: ${routingKey}`, error);
          channel.nack(msg, false, false); // Dead-letter
        }
      });

      this.logger.log(`Subscribed to: ${routingKey} -> ${queueName}`);
    });
  }

  async onModuleDestroy() {
    await this.channel?.close();
    await this.connection?.close();
  }
}
