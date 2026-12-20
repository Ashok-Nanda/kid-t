import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { DriverVerificationStatus, VehicleStatus } from '@kid-t/shared';

export class CreateChildDto {
  @ApiProperty({ example: 'KID-002' })
  @IsString()
  @MinLength(2)
  displayCode!: string;

  @ApiProperty({ example: 'Aarav Sharma (Synthetic)' })
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiPropertyOptional({ example: 'North Zone Pickup' })
  @IsOptional()
  @IsString()
  gradeOrGroup?: string;
}

export class LinkGuardianDto {
  @ApiProperty()
  @IsUUID()
  guardianUserId!: string;

  @ApiProperty({ example: 'Parent' })
  @IsString()
  @MinLength(2)
  relationship!: string;

  @ApiPropertyOptional({ example: 'private://org/demo/consent/doc-1.pdf' })
  @IsOptional()
  @IsString()
  proofReference?: string;
}

export class CreateDriverDto {
  @ApiProperty()
  @IsUUID()
  userId!: string;

  @ApiProperty({ example: 'SYN-DL-0002' })
  @IsString()
  @MinLength(4)
  licenseNumber!: string;
}

export class SubmitDriverVerificationDto {
  @ApiProperty({
    description: 'Opaque private object storage key (public HTTP/HTTPS URLs are rejected)',
    example: 'private://org/kid-t-auto-network/drivers/drv-01/license.pdf',
  })
  @IsString()
  @MinLength(8)
  evidenceObjectKey!: string;
}

export class ReviewDriverVerificationDto {
  @ApiProperty({ enum: [DriverVerificationStatus.APPROVED, DriverVerificationStatus.REJECTED] })
  @IsEnum([DriverVerificationStatus.APPROVED, DriverVerificationStatus.REJECTED])
  decision!: 'APPROVED' | 'REJECTED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reviewNotes?: string;

  @ApiPropertyOptional({ example: '2027-12-31T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class CreateVehicleDto {
  @ApiProperty({ example: 'KA-01-AU-5678' })
  @IsString()
  @MinLength(3)
  registrationNumber!: string;

  @ApiProperty({ minimum: 1, maximum: 120 })
  @IsInt()
  @Min(1)
  @Max(120)
  capacity!: number;
}

export class UpdateVehicleStatusDto {
  @ApiProperty({ enum: Object.values(VehicleStatus) })
  @IsEnum(VehicleStatus)
  status!: VehicleStatus;
}

export class RouteStopInputDto {
  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  sequence!: number;

  @ApiProperty({ example: 'North Gate Stop' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 12.9716 })
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 77.5946 })
  @IsLongitude()
  longitude!: number;
}

export class CreateRouteDto {
  @ApiProperty({ example: 'RT-SOUTH-AM' })
  @IsString()
  @MinLength(2)
  code!: string;

  @ApiProperty({ example: 'South Corridor Morning' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ type: [RouteStopInputDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => RouteStopInputDto)
  stops!: RouteStopInputDto[];
}

export class CreateScheduleDto {
  @ApiProperty()
  @IsUUID()
  routeId!: string;

  @ApiProperty({ example: 'Weekday Morning Pickup' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: ['MON', 'TUE', 'WED', 'THU', 'FRI'] })
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  daysOfWeek!: string[];

  @ApiProperty({ example: '07:30' })
  @IsString()
  @MinLength(4)
  departureTimeUtc!: string;
}

export class CreateJourneyDto {
  @ApiProperty()
  @IsUUID()
  routeId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  scheduleId?: string;

  @ApiProperty()
  @IsUUID()
  driverId!: string;

  @ApiProperty()
  @IsUUID()
  vehicleId!: string;

  @ApiProperty({ example: '2026-12-20T07:30:00.000Z' })
  @IsDateString()
  serviceDate!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  passengerChildIds!: string[];
}
