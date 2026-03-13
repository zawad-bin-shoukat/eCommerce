import { Controller, Get, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { firstValueFrom, timeout, catchError } from 'rxjs';
import { of } from 'rxjs';

interface ServiceHealth {
  name: string;
  url: string;
  status: 'up' | 'down';
  responseTime?: number;
}

@ApiTags('Gateway')
@Controller()
export class GatewayController {
  private readonly logger = new Logger(GatewayController.name);
  private readonly services: { name: string; url: string }[];

  constructor(
    private httpService: HttpService,
    private configService: ConfigService,
  ) {
    this.services = [
      { name: 'auth-service', url: this.configService.get('AUTH_SERVICE_URL', 'http://localhost:3001') },
      { name: 'user-service', url: this.configService.get('USER_SERVICE_URL', 'http://localhost:3002') },
      { name: 'product-service', url: this.configService.get('PRODUCT_SERVICE_URL', 'http://localhost:3003') },
      { name: 'cart-service', url: this.configService.get('CART_SERVICE_URL', 'http://localhost:3004') },
      { name: 'order-service', url: this.configService.get('ORDER_SERVICE_URL', 'http://localhost:3005') },
      { name: 'payment-service', url: this.configService.get('PAYMENT_SERVICE_URL', 'http://localhost:3006') },
      { name: 'notification-service', url: this.configService.get('NOTIFICATION_SERVICE_URL', 'http://localhost:3007') },
    ];
  }

  @Get('health')
  @ApiOperation({ summary: 'Gateway health check' })
  health() {
    return {
      status: 'ok',
      service: 'api-gateway',
      timestamp: new Date().toISOString(),
    };
  }

  @Get('health/all')
  @ApiOperation({ summary: 'Aggregated health check for all services' })
  async healthAll() {
    const checks: ServiceHealth[] = await Promise.all(
      this.services.map(async (svc) => {
        const start = Date.now();
        try {
          await firstValueFrom(
            this.httpService.get(`${svc.url}/health`).pipe(
              timeout(3000),
              catchError(() => of(null)),
            ),
          );
          return {
            name: svc.name,
            url: svc.url,
            status: 'up' as const,
            responseTime: Date.now() - start,
          };
        } catch {
          return {
            name: svc.name,
            url: svc.url,
            status: 'down' as const,
            responseTime: Date.now() - start,
          };
        }
      }),
    );

    const allUp = checks.every((c) => c.status === 'up');

    return {
      status: allUp ? 'ok' : 'degraded',
      timestamp: new Date().toISOString(),
      services: checks,
    };
  }

  @Get()
  @ApiOperation({ summary: 'API Gateway information' })
  info() {
    return {
      name: 'E-Commerce API Gateway',
      version: '1.0.0',
      endpoints: {
        auth: '/api/auth/*',
        users: '/api/users/*',
        products: '/api/products/*',
        categories: '/api/categories/*',
        cart: '/api/cart/*',
        orders: '/api/orders/*',
        payments: '/api/payments/*',
      },
      docs: '/docs',
    };
  }
}
