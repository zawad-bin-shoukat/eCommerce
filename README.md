# 🛒 ShopVerse — E-Commerce Microservices Platform

A production-grade, microservices-based e-commerce platform built with **NestJS**, **Next.js 14**, **PostgreSQL**, **Redis**, and **RabbitMQ**.

---

## 📁 Project Structure

```
ecommerce/
├── backend/                    ← All backend code
│   ├── services/
│   │   ├── auth-service/       (Port 3001) — JWT auth, roles, Redis token blacklist
│   │   ├── user-service/       (Port 3002) — Profiles & addresses
│   │   ├── product-service/    (Port 3003) — Products, categories, reviews, inventory
│   │   ├── cart-service/       (Port 3004) — Cart with stock validation
│   │   ├── order-service/      (Port 3005) — Orders, lifecycle, RabbitMQ events
│   │   ├── payment-service/    (Port 3006) — Stripe, idempotency, webhooks
│   │   ├── notification-service/ (Port 3007) — Email via RabbitMQ consumers
│   │   └── api-gateway/        (Port 3000) — Reverse proxy, rate limiting
│   ├── packages/shared/        — Shared constants & TypeScript interfaces
│   └── scripts/                — Database init SQL
├── frontend/                   ← Next.js 14 App (Port 4000)
├── docker-compose.yml          — Full orchestration
└── .env.example                — Root environment template
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 20+** — [Download](https://nodejs.org/)
- **Docker & Docker Compose** — [Download](https://www.docker.com/products/docker-desktop/)

### Step 1: Start Infrastructure (PostgreSQL, Redis, RabbitMQ)

```bash
# From the project root
docker compose up -d postgres redis rabbitmq
```

Verify they're running:
```bash
docker compose ps
```

You should see:
| Container | Port | Dashboard |
|-----------|------|-----------|
| `ecom-postgres` | `5432` | — |
| `ecom-redis` | `6379` | — |
| `ecom-rabbitmq` | `5672` | [http://localhost:15672](http://localhost:15672) (user: `ecommerce` / pass: `rabbitmq_secret_2024`) |

---

### Step 2: Start Backend Services

**Option A — Docker (Recommended):**
```bash
docker compose up -d
# This starts ALL services including frontend
```

**Option B — Manual (for development):**

Open **separate terminals** for each service:

```bash
# Terminal 1 — Auth Service
cd backend/services/auth-service
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run start:dev

# Terminal 2 — User Service
cd backend/services/user-service
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run start:dev

# Terminal 3 — Product Service
cd backend/services/product-service
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run start:dev

# Terminal 4 — Cart Service
cd backend/services/cart-service
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run start:dev

# Terminal 5 — Order Service
cd backend/services/order-service
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run start:dev

# Terminal 6 — Payment Service
cd backend/services/payment-service
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run start:dev

# Terminal 7 — Notification Service
cd backend/services/notification-service
cp .env.example .env
npm install
npm run start:dev

# Terminal 8 — API Gateway (start this LAST)
cd backend/services/api-gateway
cp .env.example .env
npm install
npm run start:dev
```

### Step 3: Start Frontend

```bash
cd frontend
npm install   # already done
npm run dev
# Open → http://localhost:4000
```

---

## 🧭 Exploring Full Functionality

### 1. 🔐 Authentication Flow

| Action | Method | Endpoint |
|--------|--------|----------|
| Register | `POST` | `/api/auth/register` |
| Login | `POST` | `/api/auth/login` |
| Refresh Token | `POST` | `/api/auth/refresh` |
| Logout | `POST` | `/api/auth/logout` |

**Try it — Register a user:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "Test1234!"}'
```

**Login and save the token:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "Test1234!"}'
# Response: { tokens: { accessToken: "...", refreshToken: "..." }, user: {...} }
```

Save the `accessToken` — all protected routes need: `Authorization: Bearer <token>`

---

### 2. 👤 User Profile

```bash
# Get profile (requires token)
curl http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer <your-token>"

# Update profile
curl -X PUT http://localhost:3000/api/users/profile \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{"firstName": "John", "lastName": "Doe", "phone": "+1234567890"}'

# Add address
curl -X POST http://localhost:3000/api/users/addresses \
  -H "Authorization: Bearer <your-token>" \
  -H "Content-Type: application/json" \
  -d '{"label": "Home", "street": "123 Main St", "city": "NYC", "state": "NY", "zip": "10001", "country": "US", "isDefault": true}'
```

---

### 3. 📦 Products & Categories

```bash
# Create a category (admin only — need ADMIN role)
curl -X POST http://localhost:3003/api/categories \
  -H "Authorization: Bearer <admin-token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Electronics", "slug": "electronics", "description": "Electronic devices"}'

# Create a product
curl -X POST http://localhost:3003/api/products \
  -H "Authorization: Bearer <admin-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Wireless Headphones",
    "slug": "wireless-headphones",
    "description": "Premium noise-cancelling headphones",
    "shortDescription": "Crystal clear audio",
    "sku": "WH-001",
    "price": 149.99,
    "compareAtPrice": 199.99,
    "categoryId": "<category-id>",
    "stock": 100
  }'

# List products
curl http://localhost:3000/api/products

# Get single product
curl http://localhost:3000/api/products/wireless-headphones

# Add a review
curl -X POST http://localhost:3003/api/products/<product-id>/reviews \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"rating": 5, "title": "Amazing!", "comment": "Best headphones ever"}'
```

---

### 4. 🛒 Cart

```bash
# Add to cart
curl -X POST http://localhost:3000/api/cart/items \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"productId": "<product-id>", "quantity": 2}'

# View cart
curl http://localhost:3000/api/cart \
  -H "Authorization: Bearer <token>"

# Update quantity
curl -X PUT http://localhost:3000/api/cart/items/<item-id> \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"quantity": 3}'

# Remove item
curl -X DELETE http://localhost:3000/api/cart/items/<item-id> \
  -H "Authorization: Bearer <token>"
```

---

### 5. 📋 Orders

```bash
# Create order from cart
curl -X POST http://localhost:3000/api/orders \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"shippingAddress": "{\"street\":\"123 Main\",\"city\":\"NYC\"}"}'
# → This publishes an "order.created" event to RabbitMQ!

# List my orders
curl http://localhost:3000/api/orders \
  -H "Authorization: Bearer <token>"

# Get order detail
curl http://localhost:3000/api/orders/<order-id> \
  -H "Authorization: Bearer <token>"
```

---

### 6. 💳 Payments

```bash
# Create payment for an order
curl -X POST http://localhost:3000/api/payments \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"orderId": "<order-id>", "amount": 299.98, "currency": "usd"}'
# → Uses Stripe (needs real key) and publishes "payment.confirmed" event
```

---

### 7. 📧 Notifications (Automatic)

The Notification Service **automatically** listens for these RabbitMQ events:
- `order.created` → Sends order confirmation email
- `payment.confirmed` → Sends payment receipt email
- `order.shipped` → Sends shipping notification email

Check RabbitMQ dashboard: [http://localhost:15672](http://localhost:15672)

---

### 8. 🌐 Frontend Pages

| Page | URL | What to explore |
|------|-----|-----------------|
| **Home** | [localhost:4000](http://localhost:4000) | Hero, categories, animations |
| **Shop** | [localhost:4000/shop](http://localhost:4000/shop) | Search, filter, sort, pagination |
| **Product** | `localhost:4000/products/<slug>` | Gallery, variants, add to cart |
| **Cart** | [localhost:4000/cart](http://localhost:4000/cart) | Quantity controls, remove, summary |
| **Checkout** | [localhost:4000/checkout](http://localhost:4000/checkout) | Address form (Zod validated) |
| **Login** | [localhost:4000/auth/login](http://localhost:4000/auth/login) | Zod validation, error handling |
| **Register** | [localhost:4000/auth/register](http://localhost:4000/auth/register) | Password confirmation |
| **Profile** | [localhost:4000/profile](http://localhost:4000/profile) | Inline edit, addresses |
| **Orders** | [localhost:4000/orders](http://localhost:4000/orders) | Status badges, order items |
| **Admin** | [localhost:4000/admin](http://localhost:4000/admin) | Service health, stats, role-gated |

---

### 9. 🩺 Health Checks

```bash
# Gateway health
curl http://localhost:3000/health

# All services health (aggregated)
curl http://localhost:3000/health/all

# Individual service health
curl http://localhost:3001/health  # Auth
curl http://localhost:3002/health  # User
curl http://localhost:3003/health  # Product
curl http://localhost:3004/health  # Cart
curl http://localhost:3005/health  # Order
curl http://localhost:3006/health  # Payment
curl http://localhost:3007/health  # Notification
```

---

### 10. 📖 Swagger API Docs

When running in dev mode, Swagger docs are available at each service:

| Service | Swagger URL |
|---------|-------------|
| Auth | [localhost:3001/docs](http://localhost:3001/docs) |
| User | [localhost:3002/docs](http://localhost:3002/docs) |
| Product | [localhost:3003/docs](http://localhost:3003/docs) |
| Cart | [localhost:3004/docs](http://localhost:3004/docs) |
| Order | [localhost:3005/docs](http://localhost:3005/docs) |
| Payment | [localhost:3006/docs](http://localhost:3006/docs) |
| Gateway | [localhost:3000/docs](http://localhost:3000/docs) |

---

## 🔄 Complete User Journey (End-to-End Test)

Follow this sequence to test the full flow:

```
1. POST /api/auth/register         → Create account
2. POST /api/auth/login            → Get tokens
3. POST /api/products              → Create products (admin)
4. GET  /api/products              → Browse catalog
5. POST /api/cart/items            → Add to cart
6. GET  /api/cart                  → View cart
7. POST /api/orders               → Place order (→ RabbitMQ event fired)
8. POST /api/payments             → Process payment (→ RabbitMQ event fired)
9. GET  /api/orders/<id>          → Check order status (should be PAID)
10. Check email / RabbitMQ dashboard → Notifications sent!
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, Tailwind CSS, React Query, Zustand, Zod |
| Backend | NestJS, Prisma ORM, class-validator |
| Database | PostgreSQL 16 (one DB per service) |
| Cache | Redis 7 (caching + distributed locks + token blacklist) |
| Messaging | RabbitMQ 3.13 (topic exchange, persistent messages) |
| Payment | Stripe (pluggable provider pattern) |
| Auth | JWT (access + refresh), bcrypt, role-based guards |
| Deployment | Docker, Docker Compose |
