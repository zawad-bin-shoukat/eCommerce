import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePaymentIntentDto {
  @ApiProperty({ example: 'order-uuid' })
  @IsString()
  orderId: string;

  @ApiProperty({ example: 99.99 })
  @IsNumber()
  @Type(() => Number)
  amount: number;

  @ApiPropertyOptional({ example: 'usd' })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiPropertyOptional({ example: 'idempotency-key-123' })
  @IsString()
  @IsOptional()
  idempotencyKey?: string;
}

export class ConfirmPaymentDto {
  @ApiProperty({ example: 'pi_stripe_payment_intent_id' })
  @IsString()
  paymentIntentId: string;
}
