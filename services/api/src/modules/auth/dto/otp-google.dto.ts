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
  @ApiPropertyOptional({
    description: 'Verified Google OAuth ID token from Google Sign-In SDK (required in production)',
  })
  @IsOptional()
  @IsString()
  @MinLength(20)
  idToken?: string;

  @ApiPropertyOptional({ example: 'driver1@kidt-auto.example' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: 'Ramesh Kumar' })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({ enum: ['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'] })
  @IsOptional()
  @IsIn(['DRIVER', 'GUARDIAN', 'ORG_ADMIN', 'SUPPORT_AGENT'])
  role?: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN' | 'SUPPORT_AGENT';
}
