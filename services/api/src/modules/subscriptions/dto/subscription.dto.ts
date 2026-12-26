import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateRazorpayOrderDto {
  @ApiProperty({ description: 'Child ID to subscribe or renew' })
  @IsString()
  @MinLength(1)
  childId!: string;

  @ApiPropertyOptional({
    description: 'Number of months to purchase (₹29/month)',
    default: 1,
    minimum: 1,
    maximum: 12,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  months?: number;
}

export class VerifyRazorpayPaymentDto {
  @ApiProperty({ description: 'Razorpay order ID returned by /orders' })
  @IsString()
  @MinLength(4)
  razorpayOrderId!: string;

  @ApiProperty({ description: 'Razorpay payment ID returned by Checkout' })
  @IsString()
  @MinLength(4)
  razorpayPaymentId!: string;

  @ApiProperty({ description: 'HMAC-SHA256 signature from Razorpay Checkout' })
  @IsString()
  @MinLength(8)
  razorpaySignature!: string;
}

export class RedeemReferralSubscriptionDto {
  @ApiProperty({
    description: 'Child ID to apply 1 free month (500 referral points)',
  })
  @IsString()
  @MinLength(1)
  childId!: string;
}

export const ADMIN_PAYMENT_SOURCES = [
  'ADMIN_MANUAL',
  'CASH',
  'UPI_MANUAL',
  'COMPLIMENTARY',
] as const;

export type AdminPaymentSource = (typeof ADMIN_PAYMENT_SOURCES)[number];

export class AdminManualSubscriptionDto {
  @ApiProperty({ description: 'Child ID to activate or extend' })
  @IsString()
  @MinLength(1)
  childId!: string;

  @ApiPropertyOptional({
    description: 'Parent user ID (resolved automatically from verified guardian link if omitted)',
  })
  @IsOptional()
  @IsString()
  parentUserId?: string;

  @ApiPropertyOptional({
    description: 'Number of months to activate/extend (1-12)',
    default: 1,
    minimum: 1,
    maximum: 12,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(12)
  months?: number;

  @ApiPropertyOptional({
    description: 'Payment collection source',
    enum: ADMIN_PAYMENT_SOURCES,
    default: 'UPI_MANUAL',
  })
  @IsOptional()
  @IsIn(ADMIN_PAYMENT_SOURCES)
  source?: AdminPaymentSource;

  @ApiPropertyOptional({
    description: 'Optional external receipt / UPI UTR reference number',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  referenceNumber?: string;

  @ApiPropertyOptional({
    description: 'Optional admin audit note',
  })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  note?: string;
}

export class AdminSendPaymentReminderDto {
  @ApiPropertyOptional({
    description: 'Specific parent user ID to remind; omit with sendToAllDue=true for bulk reminder',
  })
  @IsOptional()
  @IsString()
  parentUserId?: string;

  @ApiPropertyOptional({
    description: 'Child display code for privacy-safe reminder context (never full name)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  childCode?: string;

  @ApiPropertyOptional({
    description: 'When true, sends reminders to all parents in the Payment Required queue',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  sendToAllDue?: boolean;
}

export const ADMIN_SUBSCRIPTION_STATUSES = [
  'ACTIVE',
  'SUSPENDED',
  'CANCELLED',
] as const;

export type AdminSubscriptionStatus =
  (typeof ADMIN_SUBSCRIPTION_STATUSES)[number];

export class AdminUpdateSubscriptionStatusDto {
  @ApiProperty({
    description: 'Target subscription status',
    enum: ADMIN_SUBSCRIPTION_STATUSES,
  })
  @IsIn(ADMIN_SUBSCRIPTION_STATUSES)
  status!: AdminSubscriptionStatus;

  @ApiPropertyOptional({ description: 'Audit reason for status change' })
  @IsOptional()
  @IsString()
  @MaxLength(240)
  reason?: string;
}

export class AdminRefundPaymentDto {
  @ApiProperty({ description: 'Reason for refunding this transaction' })
  @IsString()
  @MinLength(3)
  @MaxLength(240)
  reason!: string;

  @ApiPropertyOptional({
    description: 'Also mark the linked subscription as CANCELLED',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  revokeSubscription?: boolean;
}
