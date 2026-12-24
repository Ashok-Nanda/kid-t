import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MinLength,
} from 'class-validator';
import {
  SupportTicketCategory,
  SupportTicketPriority,
  SupportTicketStatus,
} from '@kid-t/shared';

export class CreateSupportTicketDto {
  @ApiProperty({ enum: Object.values(SupportTicketCategory) })
  @IsEnum(SupportTicketCategory)
  category!: SupportTicketCategory;

  @ApiPropertyOptional({ enum: Object.values(SupportTicketPriority) })
  @IsOptional()
  @IsEnum(SupportTicketPriority)
  priority?: SupportTicketPriority;

  @ApiProperty({ example: 'Auto driver delayed near Green Park Gate' })
  @IsString()
  @MinLength(4)
  subject!: string;

  @ApiProperty({ example: 'Parent reported 15 minute wait at morning pickup stop.' })
  @IsString()
  @MinLength(5)
  description!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  journeyId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  onBehalfOfUserId?: string;
}

export class UpdateSupportTicketDto {
  @ApiPropertyOptional({ enum: Object.values(SupportTicketStatus) })
  @IsOptional()
  @IsEnum(SupportTicketStatus)
  status?: SupportTicketStatus;

  @ApiPropertyOptional({ enum: Object.values(SupportTicketPriority) })
  @IsOptional()
  @IsEnum(SupportTicketPriority)
  priority?: SupportTicketPriority;

  @ApiPropertyOptional({ nullable: true })
  @IsOptional()
  @IsUUID()
  assignedToUserId?: string | null;
}

export class ReplySupportTicketDto {
  @ApiProperty({ example: 'Contacted driver Ramesh; auto is 3 minutes away.' })
  @IsString()
  @MinLength(2)
  message!: string;
}
