import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';

export class SendOtpDto {
  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MinLength(10)
  phone!: string;

  @ApiPropertyOptional({ enum: ['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'] })
  @IsOptional()
  @IsIn(['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'])
  role?: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN' | 'SUPPORT_AGENT';
}

export class VerifyOtpDto {
  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MinLength(10)
  phone!: string;

  @ApiProperty({ example: '130120' })
  @IsString()
  @MinLength(4)
  otp!: string;

  @ApiPropertyOptional({ enum: ['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'] })
  @IsOptional()
  @IsIn(['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'])
  role?: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN' | 'SUPPORT_AGENT';

  @ApiPropertyOptional({ example: 'Ramesh Kumar' })
  @IsOptional()
  @IsString()
  displayName?: string;
}

export class GoogleAuthDto {
  @ApiProperty({ example: 'driver1@kidt-auto.example' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ example: 'Ramesh Kumar' })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({ enum: ['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'] })
  @IsOptional()
  @IsIn(['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'])
  role?: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN' | 'SUPPORT_AGENT';
}
