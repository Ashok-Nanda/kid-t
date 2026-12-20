import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';
import { PickupDropEventType } from '@kid-t/shared';

export class SubmitLocationDto {
  @ApiProperty({ example: 12.9716 })
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 77.5946 })
  @IsLongitude()
  longitude!: number;

  @ApiPropertyOptional({ example: 8.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  accuracyMeters?: number;

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  @IsDateString()
  recordedAt!: string;
}

export class RecordPickupDropDto {
  @ApiProperty()
  @IsUUID()
  childId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  stopId?: string;

  @ApiProperty({ enum: Object.values(PickupDropEventType) })
  @IsEnum(PickupDropEventType)
  eventType!: PickupDropEventType;

  @ApiProperty({
    description: 'Client-generated idempotency key for safe offline retry',
    example: 'evt-journey1-child1-pickup-001',
  })
  @IsString()
  @MinLength(8)
  idempotencyKey!: string;

  @ApiProperty({ example: '2026-12-19T12:05:00.000Z' })
  @IsDateString()
  recordedAt!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
