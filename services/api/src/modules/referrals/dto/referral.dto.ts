import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class InviteReferralDto {
  @ApiProperty({ example: 'Meena Reddy' })
  @IsString()
  @MinLength(2)
  referredName!: string;

  @ApiProperty({ example: '+91 98765 00001' })
  @IsString()
  @MinLength(5)
  referredContact!: string;
}
