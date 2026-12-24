import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class AskAssistantDto {
  @ApiProperty({ example: 'What happened latest and what requires my action?' })
  @IsString()
  @MinLength(2)
  question!: string;

  @ApiPropertyOptional({ enum: ['admin', 'support'] })
  @IsOptional()
  @IsIn(['admin', 'support'])
  panelContext?: 'admin' | 'support';
}
