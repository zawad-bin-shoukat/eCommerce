import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsArray,
  IsInt,
  Min,
  IsEnum,
  IsUUID,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

// ─── Category DTOs ───

export class CreateCategoryDto {
  @ApiProperty({ example: 'Electronics' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'All electronic devices' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  parentId?: string;
}

export class UpdateCategoryDto extends CreateCategoryDto {
  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// ─── Product DTOs ───

export class CreateProductDto {
  @ApiProperty({ example: 'iPhone 15 Pro Max' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'The latest iPhone with A17 Pro chip' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 'Latest iPhone model' })
  @IsString()
  @IsOptional()
  shortDescription?: string;

  @ApiProperty({ example: 'IPHONE-15-PM-256' })
  @IsString()
  sku: string;

  @ApiProperty({ example: 1199.99 })
  @IsNumber()
  @Type(() => Number)
  price: number;

  @ApiPropertyOptional({ example: 1299.99 })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  compareAtPrice?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  isDigital?: boolean;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  digitalFileUrl?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  seoTitle?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  seoDescription?: string;

  @ApiPropertyOptional()
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  seoKeywords?: string[];
}

export class UpdateProductDto extends CreateProductDto {
  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

// ─── Variant DTOs ───

export class CreateVariantDto {
  @ApiProperty({ example: 'Blue / 256GB' })
  @IsString()
  name: string;

  @ApiProperty({ example: 'IPHONE-15-PM-256-BL' })
  @IsString()
  sku: string;

  @ApiProperty({ example: 1199.99 })
  @IsNumber()
  @Type(() => Number)
  price: number;

  @ApiPropertyOptional({ example: 50, default: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  stock?: number;

  @ApiPropertyOptional({ example: { color: 'Blue', storage: '256GB' } })
  @IsOptional()
  attributes?: Record<string, any>;
}

export class UpdateVariantDto extends CreateVariantDto {}

// ─── Image DTOs ───

export class CreateImageDto {
  @ApiProperty({ example: 'https://cdn.example.com/iphone.jpg' })
  @IsString()
  url: string;

  @ApiPropertyOptional({ example: 'iPhone 15 Pro Max front view' })
  @IsString()
  @IsOptional()
  alt?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsInt()
  @IsOptional()
  @Type(() => Number)
  position?: number;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

// ─── Review DTOs ───

export class CreateReviewDto {
  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Type(() => Number)
  rating: number;

  @ApiPropertyOptional({ example: 'Great phone!' })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ example: 'Best phone I have ever owned.' })
  @IsString()
  @IsOptional()
  body?: string;
}

// ─── Inventory DTOs ───

export class UpdateInventoryDto {
  @ApiProperty({ example: 100 })
  @IsInt()
  @Min(0)
  @Type(() => Number)
  quantity: number;

  @ApiPropertyOptional({ example: 10 })
  @IsInt()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  lowStockThreshold?: number;
}

// ─── Query DTOs ───

export class ProductQueryDto {
  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  page?: number = 1;

  @ApiPropertyOptional({ example: 20 })
  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 20;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'price_asc' })
  @IsString()
  @IsOptional()
  sort?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  minPrice?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  maxPrice?: number;
}
