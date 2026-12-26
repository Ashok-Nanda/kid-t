import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Min,
  MinLength,
} from 'class-validator';

export class RequestAutoRideDto {
  @ApiProperty()
  @IsUUID()
  childId!: string;

  @ApiProperty({ example: 'Green Park Gate, North Zone' })
  @IsString()
  @MinLength(3)
  pickupAddress!: string;

  @ApiProperty({ example: 'Main Road Tuition Center' })
  @IsString()
  @MinLength(3)
  dropoffAddress!: string;

  @ApiPropertyOptional({ example: 'Wait near main gate' })
  @IsOptional()
  @IsString()
  instructions?: string;
}

export class VerifyCodeDto {
  @ApiProperty({ example: '4821', minLength: 4, maxLength: 6 })
  @IsString()
  @Length(4, 6)
  code!: string;
}

export class RideLocationDto {
  @ApiProperty({ example: 12.9716 })
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 77.5946 })
  @IsLongitude()
  longitude!: number;

  @ApiPropertyOptional({ example: 7.5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  accuracyMeters?: number;
}
