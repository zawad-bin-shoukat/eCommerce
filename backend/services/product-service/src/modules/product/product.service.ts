import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { RedisService } from "../../redis/redis.service";
import {
  CreateCategoryDto,
  UpdateCategoryDto,
  CreateProductDto,
  UpdateProductDto,
  CreateVariantDto,
  UpdateVariantDto,
  CreateImageDto,
  CreateReviewDto,
  UpdateInventoryDto,
  ProductQueryDto,
} from "./dto/product.dto";

@Injectable()
export class ProductService {
  private readonly CACHE_TTL = 300; // 5 minutes
  private readonly CACHE_PREFIX = "products:";

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  // ─── Categories ───

  async getCategories() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      include: { children: { where: { isActive: true } } },
      orderBy: { name: "asc" },
    });
  }

  async getCategoryBySlug(slug: string) {
    const category = await this.prisma.category.findUnique({
      where: { slug },
      include: {
        children: { where: { isActive: true } },
        parent: true,
      },
    });
    if (!category) throw new NotFoundException("Category not found");
    return category;
  }

  async createCategory(dto: CreateCategoryDto) {
    const slug = this.generateSlug(dto.name);

    const existing = await this.prisma.category.findUnique({ where: { slug } });
    if (existing)
      throw new ConflictException("Category with this name already exists");

    return this.prisma.category.create({
      data: { ...dto, slug },
    });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException("Category not found");

    const data: any = { ...dto };
    if (dto.name) {
      data.slug = this.generateSlug(dto.name);
    }

    return this.prisma.category.update({
      where: { id },
      data,
    });
  }

  async deleteCategory(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id } });
    if (!category) throw new NotFoundException("Category not found");

    // Soft delete
    return this.prisma.category.update({
      where: { id },
      data: { isActive: false },
    });
  }

  // ─── Products ───

  async getProducts(query: ProductQueryDto) {
    const cacheKey = `${this.CACHE_PREFIX}list:${JSON.stringify(query)}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const {
      page = 1,
      limit = 20,
      search,
      categoryId,
      sort,
      minPrice,
      maxPrice,
    } = query;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ];
    }

    if (categoryId) where.categoryId = categoryId;

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = minPrice;
      if (maxPrice) where.price.lte = maxPrice;
    }

    let orderBy: any = { createdAt: "desc" };
    if (sort) {
      const [field, direction] = sort.split("_");
      if (["price", "name", "createdAt"].includes(field)) {
        orderBy = { [field]: direction === "asc" ? "asc" : "desc" };
      }
    }

    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { where: { isPrimary: true }, take: 1 },
          _count: { select: { reviews: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    const result = {
      data: products,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };

    await this.redis.set(cacheKey, JSON.stringify(result), this.CACHE_TTL);
    return result;
  }

  async getProductBySlug(slug: string) {
    const cacheKey = `${this.CACHE_PREFIX}slug:${slug}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached);

    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
        variants: { where: { isActive: true } },
        images: { orderBy: { position: "asc" } },
        reviews: {
          where: { isApproved: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        inventory: true,
      },
    });

    if (!product) throw new NotFoundException("Product not found");

    await this.redis.set(cacheKey, JSON.stringify(product), this.CACHE_TTL);
    return product;
  }

  async getProductById(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        variants: true,
        images: { orderBy: { position: "asc" } },
        inventory: true,
      },
    });

    if (!product) throw new NotFoundException("Product not found");
    return product;
  }

  async createProduct(dto: CreateProductDto) {
    const slug = this.generateSlug(dto.name);

    const existingSku = await this.prisma.product.findUnique({
      where: { sku: dto.sku },
    });
    if (existingSku) throw new ConflictException("SKU already exists");

    const product = await this.prisma.product.create({
      data: {
        ...dto,
        slug,
        price: dto.price,
        compareAtPrice: dto.compareAtPrice,
      },
      include: { category: true },
    });

    // Create default inventory record
    await this.prisma.inventory.create({
      data: { productId: product.id, quantity: 0 },
    });

    await this.invalidateProductCache();
    return product;
  }

  async updateProduct(id: string, dto: UpdateProductDto) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException("Product not found");

    const data: any = { ...dto };
    if (dto.name) {
      data.slug = this.generateSlug(dto.name);
    }

    const updated = await this.prisma.product.update({
      where: { id },
      data,
      include: { category: true },
    });

    await this.invalidateProductCache();
    return updated;
  }

  async deleteProduct(id: string) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException("Product not found");

    await this.prisma.product.update({
      where: { id },
      data: { isActive: false },
    });

    await this.invalidateProductCache();
    return { message: "Product deleted" };
  }

  // ─── Variants ───

  async addVariant(productId: string, dto: CreateVariantDto) {
    await this.ensureProductExists(productId);

    const variant = await this.prisma.productVariant.create({
      data: {
        productId,
        ...dto,
        attributes: dto.attributes || {},
      },
    });

    // Create inventory for variant
    await this.prisma.inventory.create({
      data: {
        productId,
        variantId: variant.id,
        quantity: dto.stock || 0,
      },
    });

    await this.invalidateProductCache();
    return variant;
  }

  async updateVariant(
    productId: string,
    variantId: string,
    dto: UpdateVariantDto,
  ) {
    await this.ensureProductExists(productId);

    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
    });
    if (!variant) throw new NotFoundException("Variant not found");

    const updated = await this.prisma.productVariant.update({
      where: { id: variantId },
      data: {
        ...dto,
        attributes:
          dto.attributes !== null && dto.attributes !== undefined
            ? dto.attributes
            : (variant.attributes as any),
      },
    });

    await this.invalidateProductCache();
    return updated;
  }

  async deleteVariant(productId: string, variantId: string) {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
    });
    if (!variant) throw new NotFoundException("Variant not found");

    await this.prisma.productVariant.update({
      where: { id: variantId },
      data: { isActive: false },
    });

    await this.invalidateProductCache();
    return { message: "Variant deleted" };
  }

  // ─── Images ───

  async addImage(productId: string, dto: CreateImageDto) {
    await this.ensureProductExists(productId);

    if (dto.isPrimary) {
      await this.prisma.productImage.updateMany({
        where: { productId, isPrimary: true },
        data: { isPrimary: false },
      });
    }

    return this.prisma.productImage.create({
      data: { productId, ...dto },
    });
  }

  async deleteImage(productId: string, imageId: string) {
    const image = await this.prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
    if (!image) throw new NotFoundException("Image not found");

    await this.prisma.productImage.delete({ where: { id: imageId } });
    return { message: "Image deleted" };
  }

  // ─── Reviews ───

  async addReview(productId: string, userId: string, dto: CreateReviewDto) {
    await this.ensureProductExists(productId);

    if (dto.rating < 1 || dto.rating > 5) {
      throw new BadRequestException("Rating must be between 1 and 5");
    }

    try {
      return await this.prisma.review.create({
        data: { productId, userId, ...dto },
      });
    } catch (error: any) {
      if (error.code === "P2002") {
        throw new ConflictException("You have already reviewed this product");
      }
      throw error;
    }
  }

  async getProductReviews(productId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      this.prisma.review.findMany({
        where: { productId, isApproved: true },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.review.count({ where: { productId, isApproved: true } }),
    ]);

    return {
      data: reviews,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async approveReview(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });
    if (!review) throw new NotFoundException("Review not found");

    return this.prisma.review.update({
      where: { id: reviewId },
      data: { isApproved: true },
    });
  }

  // ─── Inventory ───

  async getInventory(productId: string) {
    return this.prisma.inventory.findMany({
      where: { productId },
      include: { variant: true },
    });
  }

  async updateInventory(
    productId: string,
    variantId: string | null,
    dto: UpdateInventoryDto,
  ) {
    const lockKey = `lock:inventory:${productId}:${variantId || "main"}`;
    const acquired = await this.redis.acquireLock(lockKey, 10);

    if (!acquired) {
      throw new ConflictException("Inventory update in progress, please retry");
    }

    try {
      const where = variantId
        ? { productId_variantId: { productId, variantId } }
        : { productId_variantId: { productId, variantId: "" } };

      return await this.prisma.inventory.upsert({
        where: {
          productId_variantId: { productId, variantId: variantId || "" },
        },
        create: {
          productId,
          variantId,
          quantity: dto.quantity,
          lowStockThreshold: dto.lowStockThreshold || 10,
        },
        update: {
          quantity: dto.quantity,
          lowStockThreshold: dto.lowStockThreshold,
        },
      });
    } finally {
      await this.redis.releaseLock(lockKey);
    }
  }

  async checkStock(
    productId: string,
    variantId?: string,
    requiredQuantity = 1,
  ) {
    const inventory = await this.prisma.inventory.findFirst({
      where: { productId, variantId: variantId || null },
    });

    if (!inventory) {
      return { inStock: false, available: 0 };
    }

    const available = inventory.quantity - inventory.reservedQuantity;
    return {
      inStock: available >= requiredQuantity,
      available,
    };
  }

  async reserveStock(
    productId: string,
    variantId: string | null,
    quantity: number,
  ) {
    const lockKey = `lock:inventory:${productId}:${variantId || "main"}`;
    const acquired = await this.redis.acquireLock(lockKey, 10);

    if (!acquired) {
      throw new ConflictException(
        "Stock reservation in progress, please retry",
      );
    }

    try {
      const inventory = await this.prisma.inventory.findFirst({
        where: { productId, variantId },
      });

      if (!inventory) throw new NotFoundException("Inventory not found");

      const available = inventory.quantity - inventory.reservedQuantity;
      if (available < quantity) {
        throw new BadRequestException("Insufficient stock");
      }

      return this.prisma.inventory.update({
        where: { id: inventory.id },
        data: { reservedQuantity: { increment: quantity } },
      });
    } finally {
      await this.redis.releaseLock(lockKey);
    }
  }

  async releaseStock(
    productId: string,
    variantId: string | null,
    quantity: number,
  ) {
    const inventory = await this.prisma.inventory.findFirst({
      where: { productId, variantId },
    });

    if (!inventory) return;

    return this.prisma.inventory.update({
      where: { id: inventory.id },
      data: {
        reservedQuantity: {
          decrement: Math.min(quantity, inventory.reservedQuantity),
        },
      },
    });
  }

  async deductStock(
    productId: string,
    variantId: string | null,
    quantity: number,
  ) {
    const inventory = await this.prisma.inventory.findFirst({
      where: { productId, variantId },
    });

    if (!inventory) throw new NotFoundException("Inventory not found");

    return this.prisma.inventory.update({
      where: { id: inventory.id },
      data: {
        quantity: { decrement: quantity },
        reservedQuantity: {
          decrement: Math.min(quantity, inventory.reservedQuantity),
        },
      },
    });
  }

  // ─── Helpers ───

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .concat("-", Date.now().toString(36));
  }

  private async ensureProductExists(productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException("Product not found");
  }

  private async invalidateProductCache() {
    await this.redis.delPattern(`${this.CACHE_PREFIX}*`);
  }
}
