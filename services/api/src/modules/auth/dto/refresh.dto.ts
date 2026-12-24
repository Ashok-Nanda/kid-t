import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, MinLength } from 'class-validator';

export class RefreshTokenDto {
  @ApiProperty()
  @IsString()
  @MinLength(16)
  refreshToken!: string;
}

export class RestoreSessionDto {
  @ApiProperty({ enum: ['DRIVER', 'GUARDIAN', 'ORG_ADMIN'] })
  @IsIn(['DRIVER', 'GUARDIAN', 'ORG_ADMIN'])
  role!: 'DRIVER' | 'GUARDIAN' | 'ORG_ADMIN';
}
