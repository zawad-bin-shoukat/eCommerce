// ─── RabbitMQ Event Names ───
export const EVENTS = {
  ORDER_CREATED: 'order.created',
  ORDER_STATUS_CHANGED: 'order.status.changed',
  PAYMENT_CONFIRMED: 'payment.confirmed',
  PAYMENT_FAILED: 'payment.failed',
  PAYMENT_REFUNDED: 'payment.refunded',
} as const;

// ─── RabbitMQ Exchange ───
export const RABBITMQ_EXCHANGE = 'ecommerce.events';

// ─── Queue Names ───
export const QUEUES = {
  ORDER_PAYMENT_CONFIRMED: 'order.payment.confirmed',
  ORDER_PAYMENT_FAILED: 'order.payment.failed',
  PAYMENT_ORDER_CREATED: 'payment.order.created',
  NOTIFICATION_ORDER_CREATED: 'notification.order.created',
  NOTIFICATION_PAYMENT_CONFIRMED: 'notification.payment.confirmed',
  NOTIFICATION_ORDER_STATUS: 'notification.order.status',
  NOTIFICATION_PAYMENT_REFUNDED: 'notification.payment.refunded',
} as const;

// ─── Order Statuses ───
export const ORDER_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PAID: 'PAID',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
  REFUNDED: 'REFUNDED',
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

// ─── Payment Statuses ───
export const PAYMENT_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  FAILED: 'FAILED',
  REFUNDED: 'REFUNDED',
  CANCELLED: 'CANCELLED',
} as const;

export type PaymentStatus = (typeof PAYMENT_STATUS)[keyof typeof PAYMENT_STATUS];

// ─── User Roles ───
export const ROLES = {
  USER: 'USER',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;

export type UserRole = (typeof ROLES)[keyof typeof ROLES];

// ─── Valid Order Status Transitions ───
export const VALID_ORDER_TRANSITIONS: Record<string, string[]> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PAID', 'CANCELLED'],
  PAID: ['SHIPPED', 'REFUNDED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

// ─── Service Ports ───
export const SERVICE_PORTS = {
  API_GATEWAY: 3000,
  AUTH_SERVICE: 3001,
  USER_SERVICE: 3002,
  PRODUCT_SERVICE: 3003,
  CART_SERVICE: 3004,
  ORDER_SERVICE: 3005,
  PAYMENT_SERVICE: 3006,
  NOTIFICATION_SERVICE: 3007,
  FRONTEND: 4000,
} as const;
