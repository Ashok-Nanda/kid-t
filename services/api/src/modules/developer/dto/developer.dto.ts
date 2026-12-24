import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class UpsertIntegrationDto {
  @ApiProperty({ example: 'RAZORPAY' })
  @IsString()
  @MinLength(2)
  provider!: string;

  @ApiPropertyOptional({ enum: ['SANDBOX', 'LIVE'] })
  @IsOptional()
  @IsIn(['SANDBOX', 'LIVE'])
  mode?: 'SANDBOX' | 'LIVE';

  @ApiProperty()
  @IsBoolean()
  isEnabled!: boolean;

  @ApiProperty({ type: 'object', additionalProperties: true })
  @IsObject()
  config!: Record<string, unknown>;

  @ApiPropertyOptional({ type: 'object', additionalProperties: { type: 'string' } })
  @IsOptional()
  @IsObject()
  secrets?: Record<string, string>;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  clearSecretKeys?: string[];
}

export class TestIntegrationDto {
  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  pingTarget?: boolean;
}
