# ShopVerse — E-Commerce Platform Documentation

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Services Breakdown](#services-breakdown)
5. [Database Schema](#database-schema)
6. [Running the Project](#running-the-project)
7. [API Endpoints](#api-endpoints)
8. [Communication Patterns](#communication-patterns)
9. [Security Features](#security-features)
10. [Development Workflow](#development-workflow)

---

## 🎯 Project Overview

**ShopVerse** is a production-grade, microservices-based e-commerce platform built with modern technologies. The platform implements a complete e-commerce solution with user authentication, product management, shopping cart, order processing, payment integration, and email notifications.

### Key Features

- 🔐 **JWT-based Authentication** with refresh tokens and role-based access control (RBAC)
- 👤 **User Management** with profiles, addresses, and preferences
- 📦 **Product Catalog** with categories, variants, images, reviews, and inventory tracking
- 🛒 **Shopping Cart** with real-time stock validation
- 📝 **Order Management** with lifecycle tracking and event-driven updates
- 💳 **Payment Processing** with Stripe integration and idempotency
- 📧 **Email Notifications** via RabbitMQ event consumers
- 🚪 **API Gateway** with rate limiting and request proxying
- 🎨 **Modern Frontend** built with Next.js 14 and Tailwind CSS

---

## 🏗️ Architecture

### Microservices Architecture

The application follows a microservices architecture pattern where each service is:

- **Independent**: Can be deployed and scaled independently
- **Isolated**: Has its own database (database-per-service pattern)
- **Specialized**: Handles a specific business domain
- **Communicating**: Uses HTTP for synchronous and RabbitMQ for asynchronous communication

```
┌─────────────────┐
│    Frontend     │ (Next.js - Port 4000)
│   (React App)   │
└────────┬────────┘
         │ HTTP
         ▼
┌─────────────────┐
│  API Gateway    │ (Port 3000)
│  Rate Limiting  │
└────────┬────────┘
         │
         ├──────────┬──────────┬──────────┬──────────┬──────────┬──────────┐
         ▼          ▼          ▼          ▼          ▼          ▼          ▼
    ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
    │  Auth  │ │  User  │ │Product │ │  Cart  │ │ Order  │ │Payment │ │ Notif. │
    │  :3001 │ │ :3002  │ │ :3003  │ │ :3004  │ │ :3005  │ │ :3006  │ │ :3007  │
    └───┬────┘ └───┬────┘ └───┬────┘ └───┬────┘ └───┬────┘ └───┬────┘ └───┬────┘
        │          │          │          │          │          │          │
        └──────────┴──────────┴──────────┴──────────┴──────────┴──────────┘
                                         │
                        ┌────────────────┼────────────────┐
                        ▼                ▼                ▼
                   ┌──────────┐   ┌──────────┐   ┌──────────┐
                   │PostgreSQL│   │  Redis   │   │ RabbitMQ │
                   │  :5433   │   │  :6379   │   │  :5672   │
                   └──────────┘   └──────────┘   └──────────┘
```

---

## 💻 Technology Stack

### Backend

- **Framework**: NestJS (Node.js/TypeScript)
- **Database**: PostgreSQL 16
- **ORM**: Prisma
- **Cache**: Redis 7
- **Message Queue**: RabbitMQ 3.13
- **Authentication**: JWT (Access + Refresh tokens)
- **Payment**: Stripe API
- **API Documentation**: Swagger/OpenAPI

### Frontend

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Custom React components
- **State Management**: React Context + Zustand
- **HTTP Client**: Axios

### Infrastructure

- **Containerization**: Docker & Docker Compose
- **Reverse Proxy**: http-proxy-middleware
- **Rate Limiting**: express-rate-limit
- **Email**: SMTP (configurable)

---

## 🔧 Services Breakdown

### 1. Auth Service (Port 3001)

**Responsibility**: Authentication & Authorization

**Features**:

- User registration with email/password
- Login with JWT access and refresh tokens
- Token refresh mechanism
- Logout with token blacklisting (Redis)
- Role-based access control (USER, ADMIN)
- Password hashing with bcrypt

**Database**: `auth_db`

- Table: `User` (id, email, password, role, createdAt, updatedAt)

**Key Endpoints**:

- `POST /auth/register` - Register new user
- `POST /auth/login` - Login and get tokens
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Logout and blacklist token

**Security**:

- Passwords hashed with bcrypt (10 rounds)
- JWT tokens with configurable expiry (15m access, 7d refresh)
- Redis-based token blacklist for logout
- Rate limiting on authentication endpoints

---

### 2. User Service (Port 3002)

**Responsibility**: User Profile & Address Management

**Features**:

- View and update user profile
- Manage multiple delivery addresses
- Set default address
- Profile image uploads (placeholder)

**Database**: `user_db`

- Table: `UserProfile` (userId, firstName, lastName, phone, dateOfBirth, profileImage)
- Table: `Address` (id, userId, label, street, city, state, zip, country, isDefault)

**Key Endpoints**:

- `GET /users/profile` - Get user profile
- `PUT /users/profile` - Update profile
- `GET /users/addresses` - List addresses
- `POST /users/addresses` - Add new address
- `PUT /users/addresses/:id` - Update address
- `DELETE /users/addresses/:id` - Delete address

---

### 3. Product Service (Port 3003)

**Responsibility**: Product Catalog, Categories, Reviews & Inventory

**Features**:

- Product CRUD operations
- Category management
- Product variants (size, color, etc.)
- Multiple product images
- Product reviews with ratings
- Inventory/stock tracking
- Redis caching for performance

**Database**: `product_db`

- Table: `Category` (id, name, slug, description)
- Table: `Product` (id, name, slug, description, price, images, categoryId)
- Table: `ProductVariant` (id, productId, sku, name, price, stock, attributes)
- Table: `Review` (id, productId, userId, rating, comment, approved)
- Table: `Inventory` (productId, variantId, quantity, reserved, lowStockThreshold)

**Key Endpoints**:
**Products**:

- `GET /products` - List products (with filters, pagination)
- `GET /products/:slug` - Get product by slug
- `POST /products` - Create product (ADMIN)
- `PUT /products/:id` - Update product (ADMIN)
- `DELETE /products/:id` - Delete product (ADMIN)

**Variants**:

- `POST /products/:id/variants` - Add variant
- `PUT /products/:id/variants/:variantId` - Update variant
- `DELETE /products/:id/variants/:variantId` - Delete variant

**Images**:

- `POST /products/:id/images` - Upload image
- `DELETE /products/:id/images/:imageId` - Delete image

**Reviews**:

- `GET /products/:id/reviews` - Get reviews
- `POST /products/:id/reviews` - Add review
- `PATCH /products/reviews/:reviewId/approve` - Approve review (ADMIN)

**Inventory**:

- `GET /products/:id/inventory` - Get inventory
- `PUT /products/:id/inventory` - Update inventory (ADMIN)
- `GET /products/:id/stock` - Check stock availability

**Categories**:

- `GET /categories` - List categories
- `GET /categories/:slug` - Get category
- `POST /categories` - Create category (ADMIN)
- `PUT /categories/:id` - Update category (ADMIN)
- `DELETE /categories/:id` - Delete category (ADMIN)

**Caching Strategy**:

- Product details cached in Redis (TTL: 5 minutes)
- Cache invalidation on updates
- Category list cached

---

### 4. Cart Service (Port 3004)

**Responsibility**: Shopping Cart Management

**Features**:

- Add/remove items from cart
- Update item quantities
- Real-time stock validation
- Calculate cart totals
- Clear cart
- Abandoned cart tracking

**Database**: `cart_db`

- Table: `Cart` (id, userId, createdAt, updatedAt, expiresAt)
- Table: `CartItem` (id, cartId, productId, variantId, quantity, price)

**Key Endpoints**:

- `GET /cart` - Get user's cart
- `POST /cart/items` - Add item to cart
- `PUT /cart/items/:itemId` - Update item quantity
- `DELETE /cart/items/:itemId` - Remove item
- `DELETE /cart` - Clear cart

**Business Logic**:

- Validates product stock before adding
- Prevents adding more than available quantity
- Calls Product Service to verify product availability
- Calculates subtotal, tax, and total

---

### 5. Order Service (Port 3005)

**Responsibility**: Order Processing & Lifecycle Management

**Features**:

- Create orders from cart
- Order status tracking
- Order history
- Admin order management
- Event publishing (via RabbitMQ)

**Database**: `order_db`

- Table: `Order` (id, userId, status, subtotal, tax, shipping, total, shippingAddress)
- Table: `OrderItem` (id, orderId, productId, variantId, quantity, price)
- Table: `OrderStatusHistory` (id, orderId, status, note, timestamp)

**Order Statuses**:

1. `PENDING` - Order created, awaiting payment
2. `PAID` - Payment successful
3. `PROCESSING` - Being prepared
4. `SHIPPED` - On the way
5. `DELIVERED` - Completed
6. `CANCELLED` - Cancelled by user/admin
7. `REFUNDED` - Payment refunded

**Key Endpoints**:

- `POST /orders` - Create order
- `GET /orders` - List user's orders
- `GET /orders/:id` - Get order details
- `PATCH /orders/:id/status` - Update status (ADMIN)
- `DELETE /orders/:id` - Cancel order

**Event Publishing** (RabbitMQ):

- `order.created` - New order created
- `order.paid` - Payment successful
- `order.shipped` - Order shipped
- `order.delivered` - Order delivered
- `order.cancelled` - Order cancelled

---

### 6. Payment Service (Port 3006)

**Responsibility**: Payment Processing with Stripe

**Features**:

- Stripe Payment Intent creation
- Payment confirmation
- Webhook handling
- Idempotency keys
- Payment history
- Refund processing

**Database**: `payment_db`

- Table: `Payment` (id, orderId, userId, amount, currency, status, stripePaymentIntentId, idempotencyKey)
- Table: `Refund` (id, paymentId, amount, reason, status, stripeRefundId)

**Payment Statuses**:

- `PENDING` - Payment initialized
- `PROCESSING` - Payment being processed
- `SUCCEEDED` - Payment successful
- `FAILED` - Payment failed
- `CANCELLED` - Payment cancelled
- `REFUNDED` - Payment refunded

**Key Endpoints**:

- `POST /payments/intent` - Create payment intent
- `POST /payments/confirm` - Confirm payment
- `POST /payments/webhook` - Stripe webhook
- `GET /payments/:id` - Get payment details
- `POST /payments/:id/refund` - Process refund (ADMIN)

**Idempotency**:

- Uses idempotency keys to prevent duplicate charges
- Stored in database with payment records

**Webhook Events**:

- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `charge.refunded`

---

### 7. Notification Service (Port 3007)

**Responsibility**: Email Notifications

**Features**:

- Consumes events from RabbitMQ
- Sends transactional emails
- Email templates
- SMTP integration

**No Database** (stateless)

**Email Types**:

- Welcome email (on registration)
- Order confirmation
- Order status updates
- Payment confirmation
- Shipping notification

**Event Subscriptions** (RabbitMQ):

- `user.registered`
- `order.created`
- `order.paid`
- `order.shipped`
- `order.delivered`

**SMTP Configuration**:

- Configurable via environment variables
- Supports Gmail, SendGrid, or any SMTP server

---

### 8. API Gateway (Port 3000)

**Responsibility**: Unified Entry Point & Request Routing

**Features**:

- Reverse proxy to all services
- Rate limiting (100 req/15min per IP)
- CORS handling
- Request logging
- Health checks
- JWT validation middleware

**Routing Map**:

```
/api/auth/*          → Auth Service (3001)
/api/users/*         → User Service (3002)
/api/products/*      → Product Service (3003)
/api/categories/*    → Product Service (3003)
/api/cart/*          → Cart Service (3004)
/api/orders/*        → Order Service (3005)
/api/payments/*      → Payment Service (3006)
```

**Security**:

- Rate limiting to prevent abuse
- Helmet.js for security headers
- Request validation
- JWT verification for protected routes

---

## 🗄️ Database Schema

### Database-per-Service Pattern

Each service has its own PostgreSQL database:

1. **auth_db**: User credentials and authentication
2. **user_db**: User profiles and addresses
3. **product_db**: Products, categories, reviews, inventory
4. **cart_db**: Shopping carts and items
5. **order_db**: Orders and order history
6. **payment_db**: Payments and refunds

### Why Database-per-Service?

- **Loose Coupling**: Services can evolve independently
- **Technology Freedom**: Each service can use different database (if needed)
- **Scalability**: Scale databases independently based on load
- **Failure Isolation**: Database failure doesn't affect all services

### Schema Initialization

All databases are automatically created by Prisma during `prisma db push` command. The init script in `backend/scripts/init-databases.sql` creates empty databases on first Docker run.

---

## 🚀 Running the Project

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- PostgreSQL client (optional, for debugging)

### Step-by-Step Process

#### Step 1: Start Infrastructure Services

```bash
# From project root
docker-compose up -d postgres redis rabbitmq

# Verify they're running
docker-compose ps

# Expected output:
# - ecom-postgres (port 5433)
# - ecom-redis (port 6379)
# - ecom-rabbitmq (port 5672, management 15672)
```

#### Step 2: Install Dependencies for All Services

```bash
# Backend services
cd backend/services/auth-service && npm install --legacy-peer-deps
cd ../user-service && npm install --legacy-peer-deps
cd ../product-service && npm install --legacy-peer-deps
cd ../cart-service && npm install --legacy-peer-deps
cd ../order-service && npm install --legacy-peer-deps
cd ../payment-service && npm install --legacy-peer-deps
cd ../notification-service && npm install --legacy-peer-deps
cd ../api-gateway && npm install --legacy-peer-deps

# Frontend
cd ../../../frontend && npm install --legacy-peer-deps
```

#### Step 3: Generate Prisma Clients

```bash
# For each service with Prisma
cd backend/services/auth-service && npx prisma generate
cd ../user-service && npx prisma generate
cd ../product-service && npx prisma generate
cd ../cart-service && npx prisma generate
cd ../order-service && npx prisma generate
cd ../payment-service && npx prisma generate
```

#### Step 4: Run Database Migrations

```bash
# Push schema to database for each service
cd backend/services/auth-service && npx prisma db push
cd ../user-service && npx prisma db push
cd ../product-service && npx prisma db push
cd ../cart-service && npx prisma db push
cd ../order-service && npx prisma db push
cd ../payment-service && npx prisma db push
```

#### Step 5: Start All Backend Services

Open separate terminals for each service:

```bash
# Terminal 1 - Auth Service
cd backend/services/auth-service && npm run start:dev

# Terminal 2 - User Service
cd backend/services/user-service && npm run start:dev

# Terminal 3 - Product Service
cd backend/services/product-service && npm run start:dev

# Terminal 4 - Cart Service
cd backend/services/cart-service && npm run start:dev

# Terminal 5 - Order Service
cd backend/services/order-service && npm run start:dev

# Terminal 6 - Payment Service
cd backend/services/payment-service && npm run start:dev

# Terminal 7 - Notification Service
cd backend/services/notification-service && npm run start:dev

# Terminal 8 - API Gateway (start this LAST)
cd backend/services/api-gateway && npm run start:dev
```

#### Step 6: Start Frontend

```bash
cd frontend
npm run dev
```

#### Step 7: Verify Everything is Running

```bash
# Check all services are listening
netstat -an | grep LISTEN | grep -E '(3000|3001|3002|3003|3004|3005|3006|3007|4000)'

# Test health endpoints
curl http://localhost:3000/health  # API Gateway
curl http://localhost:3001/health  # Auth Service
curl http://localhost:3003/health  # Product Service

# Open frontend
open http://localhost:4000
```

### Current Status ✅

All services are now running successfully:

- ✅ PostgreSQL (port 5433)
- ✅ Redis (port 6379)
- ✅ RabbitMQ (port 5672, UI: 15672)
- ✅ Auth Service (port 3001)
- ✅ User Service (port 3002)
- ✅ Product Service (port 3003)
- ✅ Cart Service (port 3004)
- ✅ Order Service (port 3005)
- ✅ Payment Service (port 3006)
- ✅ Notification Service (port 3007)
- ✅ API Gateway (port 3000)
- ✅ Frontend (port 4000)

---

## 📡 API Endpoints

### Authentication Endpoints (via API Gateway)

#### Register User

```bash
POST http://localhost:3000/api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

Response: {
  "user": { "id": "...", "email": "...", "role": "USER" },
  "tokens": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

#### Login

```bash
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123!"
}

Response: { /* same as register */ }
```

#### Refresh Token

```bash
POST http://localhost:3000/api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}

Response: {
  "accessToken": "new_token...",
  "refreshToken": "new_refresh_token..."
}
```

#### Logout

```bash
POST http://localhost:3000/api/auth/logout
Authorization: Bearer <access_token>

Response: { "message": "Logged out successfully" }
```

### User Profile Endpoints

#### Get Profile

```bash
GET http://localhost:3000/api/users/profile
Authorization: Bearer <access_token>

Response: {
  "userId": "...",
  "email": "...",
  "profile": {
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1234567890"
  }
}
```

#### Update Profile

```bash
PUT http://localhost:3000/api/users/profile
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "phone": "+1234567890"
}
```

### Product Endpoints

#### List Products

```bash
GET http://localhost:3000/api/products?page=1&limit=20&category=electronics&search=laptop

Response: {
  "data": [
    {
      "id": "...",
      "name": "Premium Laptop",
      "slug": "premium-laptop",
      "price": 999.99,
      "images": ["url1", "url2"],
      "category": { "name": "Electronics" },
      "variants": [...]
    }
  ],
  "total": 100,
  "page": 1,
  "limit": 20
}
```

#### Get Product Details

```bash
GET http://localhost:3000/api/products/premium-laptop

Response: {
  "id": "...",
  "name": "Premium Laptop",
  "description": "...",
  "price": 999.99,
  "images": [...],
  "variants": [...],
  "reviews": [...]
}
```

### Cart Endpoints

#### Add to Cart

```bash
POST http://localhost:3000/api/cart/items
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "productId": "product_id",
  "variantId": "variant_id",
  "quantity": 2
}
```

#### Get Cart

```bash
GET http://localhost:3000/api/cart
Authorization: Bearer <access_token>

Response: {
  "id": "cart_id",
  "items": [
    {
      "id": "item_id",
      "product": { "name": "...", "price": 999.99 },
      "quantity": 2,
      "subtotal": 1999.98
    }
  ],
  "totals": {
    "subtotal": 1999.98,
    "tax": 199.99,
    "total": 2199.97
  }
}
```

### Order Endpoints

#### Create Order

```bash
POST http://localhost:3000/api/orders
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "shippingAddressId": "address_id",
  "paymentMethod": "stripe"
}

Response: {
  "id": "order_id",
  "status": "PENDING",
  "total": 2199.97,
  "items": [...],
  "shippingAddress": {...}
}
```

#### Get Orders

```bash
GET http://localhost:3000/api/orders
Authorization: Bearer <access_token>

Response: {
  "data": [
    {
      "id": "order_id",
      "status": "DELIVERED",
      "total": 2199.97,
      "createdAt": "2026-02-19T..."
    }
  ]
}
```

---

## 🔄 Communication Patterns

### 1. Synchronous Communication (HTTP/REST)

Used for:

- Client to API Gateway
- API Gateway to microservices
- Inter-service calls (e.g., Cart → Product validation)

**Example Flow**: Add to Cart

```
Client → API Gateway → Cart Service → Product Service → Cart Service → Client
                                    (validate stock)
```

### 2. Asynchronous Communication (RabbitMQ)

Used for:

- Event-driven notifications
- Decoupled service communication
- Background jobs

**Example Flow**: Order Placed

```
Order Service → RabbitMQ → Notification Service → Email Sent
```

**Message Queue Structure**:

- Exchange: `ecommerce.events` (topic exchange)
- Queues:
  - `notification.queue` (binds to all event patterns)
  - `analytics.queue` (future use)
  - `inventory.queue` (future use)

### 3. Caching Strategy (Redis)

Used for:

- JWT token blacklist (auth service)
- Product details cache (product service)
- Session data
- Rate limiting counters

---

## 🔒 Security Features

### 1. Authentication & Authorization

- **JWT Tokens**: Stateless authentication
- **Refresh Tokens**: Long-lived tokens for getting new access tokens
- **Token Blacklist**: Redis-based blacklist for logout
- **RBAC**: Role-based access (USER, ADMIN)

### 2. Password Security

- **Bcrypt Hashing**: 10 rounds
- **Password Validation**: Minimum length, complexity requirements
- **No Plain Text Storage**: Only hashed passwords in DB

### 3. API Security

- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS**: Configured to allow frontend domain
- **Helmet**: Security headers (XSS, CSP, etc.)
- **Input Validation**: class-validator on all DTOs
- **SQL Injection Protection**: Prisma ORM parameterized queries

### 4. Payment Security

- **Stripe Integration**: PCI compliant
- **Idempotency Keys**: Prevent duplicate charges
- **Webhook Verification**: Stripe signature validation
- **No Card Storage**: Cards stored by Stripe only

---

## 🛠️ Development Workflow

### Adding a New Feature

1. **Identify the Service**: Determine which microservice handles the feature
2. **Update Prisma Schema**: Add new models/fields
3. **Generate Client**: Run `npx prisma generate`
4. **Migrate Database**: Run `npx prisma db push`
5. **Create DTOs**: Define request/response types
6. **Implement Business Logic**: Service layer
7. **Add Controller Endpoints**: API routes
8. **Update API Gateway**: Add routing if needed
9. **Test**: Unit and E2E tests
10. **Document**: Update API documentation

### Common Commands

```bash
# Development
npm run start:dev          # Start service in watch mode
npm run build              # Build service
npm run start:prod         # Start production build

# Database
npx prisma generate        # Generate Prisma Client
npx prisma db push         # Push schema to database
npx prisma studio          # Open Prisma Studio GUI
npx prisma db seed         # Run seed file

# Testing
npm run test               # Run unit tests
npm run test:e2e           # Run E2E tests
npm run test:cov           # Run with coverage

# Docker
docker-compose up -d       # Start all services
docker-compose down        # Stop all services
docker-compose logs -f     # View logs
docker-compose ps          # List running containers
```

### Environment Variables

Each service has a `.env` file with:

- Database connection (DATABASE_URL)
- Redis connection (REDIS_HOST, REDIS_PASSWORD)
- RabbitMQ connection (RABBITMQ_URL)
- Service-specific configs (JWT secrets, Stripe keys, etc.)

---

## 🎯 Next Steps & Enhancements

### Immediate Improvements

1. **Unit Tests**: Add comprehensive test coverage
2. **E2E Tests**: API integration tests
3. **Logging**: Centralized logging (ELK stack)
4. **Monitoring**: Prometheus + Grafana
5. **API Documentation**: Swagger UI for all services

### Future Features

1. **Search**: Elasticsearch integration
2. **Image Upload**: AWS S3 or Cloudinary
3. **Real-time Updates**: WebSockets for order tracking
4. **Admin Dashboard**: Separate admin frontend
5. **Analytics**: Order and user analytics
6. **Recommendations**: Product recommendation engine
7. **Mobile App**: React Native app
8. **Social Login**: OAuth (Google, Facebook)

---

## 📞 Support & Troubleshooting

### Common Issues

**Issue**: Service won't start

```bash
# Check if port is already in use
lsof -i :3001  # Replace with service port

# Kill process if needed
kill -9 <PID>
```

**Issue**: Database connection error

```bash
# Check if PostgreSQL is running
docker-compose ps

# Check DATABASE_URL in .env
cat backend/services/auth-service/.env

# Verify databases exist
docker exec -it ecom-postgres psql -U ecommerce -l
```

**Issue**: RabbitMQ connection failed

```bash
# Check RabbitMQ status
docker-compose logs rabbitmq

# Access management UI
open http://localhost:15672
# Login: ecommerce / rabbitmq_secret_2024
```

**Issue**: Redis connection error

```bash
# Test Redis connection
docker exec -it ecom-redis redis-cli -a redis_secret_2024 ping
# Expected: PONG
```

### Health Check URLs

- API Gateway: http://localhost:3000/health
- Auth Service: http://localhost:3001/health
- User Service: http://localhost:3002/health
- Product Service: http://localhost:3003/health
- Cart Service: http://localhost:3004/health
- Order Service: http://localhost:3005/health
- Payment Service: http://localhost:3006/health
- Notification Service: http://localhost:3007/health
- Frontend: http://localhost:4000

### Logs

```bash
# View service logs
cd backend/services/auth-service && npm run start:dev

# Docker logs
docker-compose logs -f postgres
docker-compose logs -f redis
docker-compose logs -f rabbitmq
```

---

## 📝 License & Credits

This project is built for educational and demonstration purposes, showcasing modern microservices architecture patterns and best practices.

**Technologies Used**:

- NestJS
- Next.js
- Prisma
- PostgreSQL
- Redis
- RabbitMQ
- Stripe
- Docker

---

**Document Version**: 1.0  
**Last Updated**: February 19, 2026  
**Status**: ✅ All services running successfully
