import { OrderStatus, PaymentStatus } from './constants';

// ─── Event Payloads ───

export interface OrderCreatedEvent {
  orderId: string;
  userId: string;
  total: number;
  items: OrderItemPayload[];
  createdAt: string;
}

export interface OrderItemPayload {
  productId: string;
  variantId?: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
}

export interface OrderStatusChangedEvent {
  orderId: string;
  userId: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
}

export interface PaymentConfirmedEvent {
  paymentId: string;
  orderId: string;
  userId: string;
  amount: number;
  paymentIntentId: string;
}

export interface PaymentFailedEvent {
  paymentId: string;
  orderId: string;
  userId: string;
  reason: string;
}

export interface PaymentRefundedEvent {
  paymentId: string;
  orderId: string;
  userId: string;
  amount: number;
}

// ─── API Response Types ───

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    role: string;
  };
  tokens: AuthTokens;
}

export interface HealthCheckResponse {
  status: 'ok' | 'degraded';
  service: string;
  timestamp: string;
}
