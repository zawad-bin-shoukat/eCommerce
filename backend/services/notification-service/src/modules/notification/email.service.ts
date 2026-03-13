import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import * as Handlebars from 'handlebars';

export interface EmailOptions {
  to: string;
  subject: string;
  template: string;
  context: Record<string, any>;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: nodemailer.Transporter;

  // Email templates
  private templates: Record<string, string> = {
    'order-created': `
      <h1 style="color: #333; margin-bottom: 8px;">Order Confirmed! 🎉</h1>
      <p style="color: #555;">Hi there! Your order <strong>#{{orderId}}</strong> has been placed successfully.</p>
      <div style="background: #f8f9fa; border-radius: 8px; padding: 16px; margin: 16px 0;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr><td style="padding: 4px 0; color: #666;">Items</td><td style="text-align: right; font-weight: 600;">{{itemCount}}</td></tr>
          <tr><td style="padding: 4px 0; color: #666;">Total</td><td style="text-align: right; font-weight: 600; font-size: 18px; color: #333;">\${{total}}</td></tr>
        </table>
      </div>
      <p style="color: #555;">We'll notify you when your order ships. Thank you for shopping with us!</p>
      <p style="margin-top: 20px;"><a href="{{siteUrl}}/orders" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600;">View Your Orders</a></p>
    `,
    'payment-confirmed': `
      <h1>Payment Received</h1>
      <p>Your payment of <strong>\${{amount}}</strong> for order <strong>#{{orderId}}</strong> has been confirmed.</p>
      <p>Your order is now being processed.</p>
    `,
    'order-shipped': `
      <h1>Your Order Has Shipped!</h1>
      <p>Great news! Your order <strong>#{{orderId}}</strong> has been shipped.</p>
      <p>You can track your order status in your account dashboard.</p>
    `,
    'order-delivered': `
      <h1>Order Delivered</h1>
      <p>Your order <strong>#{{orderId}}</strong> has been delivered.</p>
      <p>We hope you enjoy your purchase! Please consider leaving a review.</p>
    `,
    'welcome': `
      <h1>Welcome to E-Commerce!</h1>
      <p>Your account has been created successfully. Start shopping now!</p>
    `,
  };

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST', 'smtp.gmail.com'),
      port: this.configService.get<number>('SMTP_PORT', 587),
      secure: false,
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASSWORD'),
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const templateStr = this.templates[options.template] || '<p>{{message}}</p>';
      const compiled = Handlebars.compile(templateStr);
      const html = compiled(options.context);

      await this.transporter.sendMail({
        from: this.configService.get('SMTP_FROM', '"E-Commerce" <noreply@ecommerce.com>'),
        to: options.to,
        subject: options.subject,
        html: this.wrapInLayout(html),
      });

      this.logger.log(`Email sent: ${options.subject} -> ${options.to}`);
    } catch (error) {
      // Don't throw - notifications should not block business flow
      this.logger.error(`Failed to send email to ${options.to}: ${(error as Error).message}`);
    }
  }

  private wrapInLayout(content: string): string {
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: 'Segoe UI', Tahoma, sans-serif; background: #f4f4f4; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 20px auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
        .body { padding: 30px; color: #333; line-height: 1.6; }
        .footer { padding: 20px; text-align: center; color: #888; font-size: 12px; border-top: 1px solid #eee; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header"><h2>E-Commerce</h2></div>
        <div class="body">${content}</div>
        <div class="footer">© 2024 E-Commerce. All rights reserved.</div>
      </div>
    </body>
    </html>`;
  }
}
