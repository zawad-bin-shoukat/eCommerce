import { Module } from '@nestjs/common';
import { ProductController, CategoryController } from './product.controller';
import { ProductService } from './product.service';

@Module({
  controllers: [ProductController, CategoryController],
  providers: [ProductService],
  exports: [ProductService],
})
export class ProductModule {}
