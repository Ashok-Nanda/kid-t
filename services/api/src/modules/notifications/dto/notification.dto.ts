import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDeviceTokenDto {
  @ApiProperty({ enum: ['ios', 'android', 'web'] })
  @IsIn(['ios', 'android', 'web'])
  platform!: 'ios' | 'android' | 'web';

  @ApiProperty({ minLength: 16 })
  @IsString()
  @MinLength(16)
  token!: string;
}

export const CAMPAIGN_AUDIENCES = ['PARENTS', 'DRIVERS', 'BOTH'] as const;
export type CampaignAudience = (typeof CAMPAIGN_AUDIENCES)[number];

export const CAMPAIGN_SEGMENTS = [
  'ALL',
  'ACTIVE_SUBSCRIPTION',
  'PAYMENT_REQUIRED',
  'BY_ZONE',
  'APPROVED_ONLY',
  'PENDING_VERIFICATION',
  'ACTIVE_ON_ROUTE',
] as const;
export type CampaignSegment = (typeof CAMPAIGN_SEGMENTS)[number];

export const CAMPAIGN_DELIVERY_MODES = [
  'SEND_NOW',
  'SCHEDULE',
  'DRAFT',
] as const;
export type CampaignDeliveryMode = (typeof CAMPAIGN_DELIVERY_MODES)[number];

export class EstimateCampaignAudienceDto {
  @ApiProperty({ enum: CAMPAIGN_AUDIENCES })
  @IsIn(CAMPAIGN_AUDIENCES)
  audience!: CampaignAudience;

  @ApiPropertyOptional({ enum: CAMPAIGN_SEGMENTS, default: 'ALL' })
  @IsOptional()
  @IsIn(CAMPAIGN_SEGMENTS)
  segment?: CampaignSegment;

  @ApiPropertyOptional({ description: 'Optional pickup zone filter (when segment=BY_ZONE)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  zone?: string;

  @ApiPropertyOptional({ description: 'Optional route ID filter' })
  @IsOptional()
  @IsString()
  routeId?: string;
}

export class CreatePushCampaignDto extends EstimateCampaignAudienceDto {
  @ApiProperty({ description: 'Internal campaign name' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiProperty({ description: 'Push notification title (lock-screen safe)' })
  @IsString()
  @MinLength(2)
  @MaxLength(65)
  title!: string;

  @ApiProperty({ description: 'Push notification body (must omit child full names & GPS)' })
  @IsString()
  @MinLength(4)
  @MaxLength(220)
  body!: string;

  @ApiPropertyOptional({ enum: ['NORMAL', 'HIGH'], default: 'NORMAL' })
  @IsOptional()
  @IsIn(['NORMAL', 'HIGH'])
  priority?: 'NORMAL' | 'HIGH';

  @ApiPropertyOptional({ description: 'App deep-link destination screen', default: 'home' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  deepLink?: string;

  @ApiPropertyOptional({ enum: CAMPAIGN_DELIVERY_MODES, default: 'SEND_NOW' })
  @IsOptional()
  @IsIn(CAMPAIGN_DELIVERY_MODES)
  deliveryMode?: CampaignDeliveryMode;

  @ApiPropertyOptional({ description: 'ISO 8601 timestamp when deliveryMode=SCHEDULE' })
  @IsOptional()
  @IsISO8601()
  scheduledAt?: string;
}
