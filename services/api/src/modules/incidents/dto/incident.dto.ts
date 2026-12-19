import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';
import { IncidentCategory, IncidentStatus } from '@kid-t/shared';

export class CreateIncidentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  journeyId?: string;

  @ApiProperty({ enum: Object.values(IncidentCategory) })
  @IsEnum(IncidentCategory)
  category!: IncidentCategory;

  @ApiProperty({ example: 'GPS signal unavailable near North Gate tunnel' })
  @IsString()
  @MinLength(5)
  summary!: string;
}

export class UpdateIncidentDto {
  @ApiProperty({ enum: [IncidentStatus.ACKNOWLEDGED, IncidentStatus.RESOLVED] })
  @IsEnum([IncidentStatus.ACKNOWLEDGED, IncidentStatus.RESOLVED])
  status!: 'ACKNOWLEDGED' | 'RESOLVED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  resolutionNotes?: string;
}
