import { Injectable, NestMiddleware, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createProxyMiddleware, RequestHandler } from "http-proxy-middleware";
import { Request, Response, NextFunction } from "express";

interface RouteConfig {
  path: string;
  target: string;
  pathRewrite?: Record<string, string>;
}

@Injectable()
export class ProxyMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ProxyMiddleware.name);
  private proxies: Map<string, RequestHandler> = new Map();

  private routes: RouteConfig[];

  constructor(private configService: ConfigService) {
    this.routes = [
      {
        path: "/api/auth",
        target: this.configService.get(
          "AUTH_SERVICE_URL",
          "http://localhost:3001",
        ),
        pathRewrite: { "^/api/auth": "/auth" },
      },
      {
        path: "/api/users",
        target: this.configService.get(
          "USER_SERVICE_URL",
          "http://localhost:3002",
        ),
        pathRewrite: { "^/api/users": "/users" },
      },
      {
        path: "/api/products",
        target: this.configService.get(
          "PRODUCT_SERVICE_URL",
          "http://localhost:3003",
        ),
        pathRewrite: { "^/api/products": "/products" },
      },
      {
        path: "/api/categories",
        target: this.configService.get(
          "PRODUCT_SERVICE_URL",
          "http://localhost:3003",
        ),
        pathRewrite: { "^/api/categories": "/categories" },
      },
      {
        path: "/api/cart",
        target: this.configService.get(
          "CART_SERVICE_URL",
          "http://localhost:3004",
        ),
        pathRewrite: { "^/api/cart": "/cart" },
      },
      {
        path: "/api/orders",
        target: this.configService.get(
          "ORDER_SERVICE_URL",
          "http://localhost:3005",
        ),
        pathRewrite: { "^/api/orders": "/orders" },
      },
      {
        path: "/api/payments",
        target: this.configService.get(
          "PAYMENT_SERVICE_URL",
          "http://localhost:3006",
        ),
        pathRewrite: { "^/api/payments": "/payments" },
      },
    ];

    // Create proxy instances
    for (const route of this.routes) {
      const proxy = createProxyMiddleware({
        target: route.target,
        changeOrigin: true,
        pathRewrite: route.pathRewrite,
        onProxyReq: (proxyReq, req: any) => {
          this.logger.debug(
            `Proxying: ${req.method} ${req.url} -> ${route.target}`,
          );
        },
        onError: (err: any, req: any, res: any) => {
          this.logger.error(
            `Proxy error: ${route.path} -> ${route.target}: ${err.message}`,
          );
          (res as Response).status(502).json({
            statusCode: 502,
            message: "Service temporarily unavailable",
            service: route.path,
          });
        },
      });
      this.proxies.set(route.path, proxy);
    }
  }

  use(req: Request, res: Response, next: NextFunction) {
    const matchedRoute = this.routes.find((route) =>
      req.originalUrl.startsWith(route.path),
    );

    if (matchedRoute) {
      const proxy = this.proxies.get(matchedRoute.path);
      if (proxy) {
        return proxy(req, res, next);
      }
    }

    next();
  }
}
