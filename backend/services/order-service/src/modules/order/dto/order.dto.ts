import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsEnum, IsObject, IsNumber } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateOrderDto {
  @ApiPropertyOptional({ example: { street: '123 Main St', city: 'NY' } })
  @IsObject()
  @IsOptional()
  shippingAddress?: any;

  @ApiPropertyOptional({ example: { street: '123 Main St', city: 'NY' } })
  @IsObject()
  @IsOptional()
  billingAddress?: any;

  @ApiPropertyOptional({ example: 'Please leave at door' })
  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateOrderStatusDto {
  @ApiProperty({ example: 'SHIPPED' })
  @IsString()
  status: string;

  @ApiPropertyOptional({ example: 'Order has been shipped via FedEx' })
  @IsString()
  @IsOptional()
  note?: string;
}
