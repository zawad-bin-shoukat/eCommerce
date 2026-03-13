# 🚀 Quick Start Guide - Docker Edition

This guide will help you run the entire E-Commerce platform with a single command!

## Prerequisites

- Docker Desktop installed and running
- At least 8GB of RAM available for Docker

## 🎯 One-Command Startup

### Option 1: Using the startup script (Recommended)

```bash
./start.sh
```

This script will:

- ✅ Check if Docker is running (and start it if needed)
- ✅ Clean up old containers
- ✅ Build all Docker images
- ✅ Start all services (frontend, backend, databases)
- ✅ Show you the service status

### Option 2: Manual Docker Compose

```bash
docker-compose up --build -d
```

## 🌐 Access Your Application

Once started, access:

- **Frontend**: http://localhost:4000
- **API Gateway**: http://localhost:3000
- **RabbitMQ Management**: http://localhost:15672
  - Username: `ecommerce`
  - Password: `rabbitmq_secret_2024`

## 🛑 Stopping Services

### Stop all services:

```bash
./stop.sh
```

Or manually:

```bash
docker-compose down
```

### Stop and remove all data (clean slate):

```bash
docker-compose down -v
```

## 📊 Monitoring Services

### View all service status:

```bash
docker-compose ps
```

### View logs for all services:

```bash
docker-compose logs -f
```

### View logs for a specific service:

```bash
docker-compose logs -f auth-service
docker-compose logs -f frontend
docker-compose logs -f api-gateway
```

### Available services:

- `postgres` - PostgreSQL database
- `redis` - Redis cache
- `rabbitmq` - Message broker
- `auth-service` - Authentication service (Port 3001)
- `user-service` - User management (Port 3002)
- `product-service` - Product catalog (Port 3003)
- `cart-service` - Shopping cart (Port 3004)
- `order-service` - Order processing (Port 3005)
- `payment-service` - Payment handling (Port 3006)
- `notification-service` - Email notifications (Port 3007)
- `api-gateway` - API Gateway (Port 3000)
- `frontend` - Next.js frontend (Port 4000)

## 🔧 Useful Commands

### Restart a specific service:

```bash
docker-compose restart auth-service
```

### Rebuild a specific service:

```bash
docker-compose up -d --build auth-service
```

### Enter a running container:

```bash
docker exec -it ecom-auth sh
docker exec -it ecom-frontend sh
```

### Check resource usage:

```bash
docker stats
```

## 🐛 Troubleshooting

### Port already in use

If you see "port already in use" errors:

```bash
# Find and kill processes using the ports
lsof -ti:3000,3001,3002,3003,3004,3005,3006,3007,4000 | xargs kill -9
```

### Services not starting

1. Check Docker Desktop has enough resources (8GB RAM minimum)
2. View service logs: `docker-compose logs [service-name]`
3. Restart Docker Desktop
4. Clean rebuild: `docker-compose down -v && docker-compose up --build -d`

### Database connection issues

The services wait for PostgreSQL to be healthy before starting. If issues persist:

```bash
docker-compose restart postgres
docker-compose restart auth-service user-service product-service
```

## 🎉 Testing the Application

1. Start all services: `./start.sh`
2. Wait ~30 seconds for all services to initialize
3. Open http://localhost:4000
4. Try creating an account at http://localhost:4000/auth/register
5. Login and explore!

## 📝 Architecture

```
┌─────────────────┐
│   Frontend      │  Port 4000
│   (Next.js)     │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  API Gateway    │  Port 3000
└────────┬────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌────────┐
│  Auth  │ │  User  │  ...and 5 more microservices
└────────┘ └────────┘
    │         │
    └────┬────┘
         ▼
┌─────────────────┐
│   PostgreSQL    │  Port 5433
│   Redis         │  Port 6379
│   RabbitMQ      │  Port 5672/15672
└─────────────────┘
```

## ⚡ Development Mode

For development with hot-reload, you can run the frontend locally:

```bash
cd frontend
npm run dev
```

This runs on port 4000 and proxies API requests to the Dockerized backend.

---

**Need help?** Check the logs with `docker-compose logs -f` or refer to PROJECT_DOCUMENTATION.md
