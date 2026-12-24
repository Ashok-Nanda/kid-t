import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { OrganizationRole } from '@kid-t/shared';

export class UpdateOrganizationDto {
  @ApiPropertyOptional({ example: 'Kid T Auto Network' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  timezone?: string;
}

export class CreateMemberDto {
  @ApiProperty({ example: 'Ananya Support' })
  @IsString()
  @MinLength(2)
  displayName!: string;

  @ApiProperty({ example: 'ananya.support@kidt-auto.example' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ example: '+919000000003' })
  @IsOptional()
  @IsString()
  @MinLength(10)
  phone?: string;

  @ApiProperty({ enum: Object.values(OrganizationRole) })
  @IsEnum(OrganizationRole)
  role!: OrganizationRole;
}

export class UpdateMemberDto {
  @ApiPropertyOptional({ enum: Object.values(OrganizationRole) })
  @IsOptional()
  @IsEnum(OrganizationRole)
  role?: OrganizationRole;

  @ApiPropertyOptional({ enum: ['ACTIVE', 'INVITED', 'REVOKED'] })
  @IsOptional()
  @IsEnum(['ACTIVE', 'INVITED', 'REVOKED'])
  status?: 'ACTIVE' | 'INVITED' | 'REVOKED';
}
