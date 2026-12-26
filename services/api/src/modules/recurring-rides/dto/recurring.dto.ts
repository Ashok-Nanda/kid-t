import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class CreateParentChildDto {
  @ApiProperty({ example: 'Kabir Sharma' })
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiPropertyOptional({ example: 'KID-102' })
  @IsOptional()
  @IsString()
  studentIdCardCode?: string;

  @ApiPropertyOptional({ example: 'Grade 3 · Wait near main gate' })
  @IsOptional()
  @IsString()
  careNotes?: string;

  @ApiPropertyOptional({ example: 'Parent' })
  @IsOptional()
  @IsString()
  relationship?: string;
}

export class LinkChildToDriverByMobileDto {
  @ApiProperty({ example: '00000000-0000-4000-8000-000000000020' })
  @IsString()
  childId!: string;

  @ApiProperty({ example: 'KID-ID-001' })
  @IsString()
  @MinLength(3)
  studentIdCardCode!: string;

  @ApiProperty({ example: '+919876543210' })
  @IsString()
  @MinLength(8)
  driverMobileNumber!: string;
}

export class DriverRouteStopInputDto {
  @ApiProperty({ example: 'Green Park Gate' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 12.9716 })
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 77.5946 })
  @IsLongitude()
  longitude!: number;

  @ApiPropertyOptional({ enum: ['PICKUP', 'DROP', 'PICKUP_DROP'], example: 'PICKUP_DROP' })
  @IsOptional()
  @IsIn(['PICKUP', 'DROP', 'PICKUP_DROP'])
  stopType?: 'PICKUP' | 'DROP' | 'PICKUP_DROP';

  @ApiPropertyOptional({ example: 50 })
  @IsOptional()
  @IsNumber()
  @Min(10)
  geofenceRadiusMeters?: number;

  @ApiPropertyOptional({ example: '07:45 AM' })
  @IsOptional()
  @IsString()
  scheduledTime?: string;

  @ApiPropertyOptional({ example: 6 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedArrivalOffsetMinutes?: number;
}

export class CreateDriverRouteDto {
  @ApiProperty({ example: 'North Zone Morning & Return' })
  @IsString()
  @MinLength(3)
  name!: string;

  @ApiProperty({ type: [DriverRouteStopInputDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => DriverRouteStopInputDto)
  stops!: DriverRouteStopInputDto[];
}

export class UpdateDriverRouteDto {
  @ApiPropertyOptional({ example: 'North Zone Updated Route' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  name?: string;

  @ApiProperty({ type: [DriverRouteStopInputDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => DriverRouteStopInputDto)
  stops!: DriverRouteStopInputDto[];
}

export class InsertRouteStopDto {
  @ApiProperty({ example: 'Central Park Gate' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ example: 12.9741 })
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 77.5968 })
  @IsLongitude()
  longitude!: number;

  @ApiProperty({
    example: 2,
    description: '1-based sequence index where the new stop is inserted between existing stops',
  })
  @IsNumber()
  @Min(1)
  insertAtSequence!: number;
}

export class AssignChildStopDto {
  @ApiProperty()
  @IsString()
  routeId!: string;

  @ApiProperty()
  @IsString()
  pickupStopId!: string;

  @ApiProperty()
  @IsString()
  dropStopId!: string;
}

export class StartRecurringRideDto {
  @ApiProperty()
  @IsString()
  routeId!: string;

  @ApiProperty({ enum: ['TO_DESTINATION', 'TO_HOME'] })
  @IsIn(['TO_DESTINATION', 'TO_HOME'])
  direction!: 'TO_DESTINATION' | 'TO_HOME';
}

export class RecurringLocationPingDto {
  @ApiProperty({ example: 12.9716 })
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 77.5946 })
  @IsLongitude()
  longitude!: number;

  @ApiProperty({ example: 32.5, description: 'Live driving speed in km/h' })
  @IsNumber()
  @Min(0)
  speedKmh!: number;

  @ApiPropertyOptional({ example: 110, description: 'Estimated seconds to next stop' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  etaSecondsToNextStop?: number;
}

export class ScanStudentIdCardDto {
  @ApiProperty({ example: 'KID-ID-001' })
  @IsString()
  @MinLength(3)
  studentIdCardCode!: string;

  @ApiProperty({ enum: ['PICKUP', 'DROP'] })
  @IsIn(['PICKUP', 'DROP'])
  eventType!: 'PICKUP' | 'DROP';

  @ApiProperty({ example: 'Green Park Gate' })
  @IsString()
  @MinLength(2)
  locationLabel!: string;

  @ApiPropertyOptional({ enum: ['ID_SCAN', 'LIST_CHECK'], example: 'ID_SCAN' })
  @IsOptional()
  @IsIn(['ID_SCAN', 'LIST_CHECK'])
  onboardType?: 'ID_SCAN' | 'LIST_CHECK';

  @ApiPropertyOptional({ example: 12.9718, description: 'Actual GPS latitude where this record was created' })
  @IsOptional()
  @IsLatitude()
  recordedLatitude?: number;

  @ApiPropertyOptional({ example: 77.5948, description: 'Actual GPS longitude where this record was created' })
  @IsOptional()
  @IsLongitude()
  recordedLongitude?: number;
}

export class RequestManualConfirmationDto {
  @ApiPropertyOptional({ example: 'child-uuid-or-id' })
  @IsOptional()
  @IsString()
  childId?: string;

  @ApiPropertyOptional({ example: 'KID-ID-001' })
  @IsOptional()
  @IsString()
  studentIdCardCode?: string;

  @ApiProperty({ enum: ['PICKUP', 'DROP'] })
  @IsIn(['PICKUP', 'DROP'])
  eventType!: 'PICKUP' | 'DROP';

  @ApiProperty({ example: 'Maple Residency Gate' })
  @IsString()
  @MinLength(2)
  stopName!: string;

  @ApiProperty({ example: 12.9716 })
  @IsLatitude()
  latitude!: number;

  @ApiProperty({ example: 77.5946 })
  @IsLongitude()
  longitude!: number;
}

export class RespondManualConfirmationDto {
  @ApiProperty({ enum: ['CONFIRMED', 'DECLINED'] })
  @IsIn(['CONFIRMED', 'DECLINED'])
  status!: 'CONFIRMED' | 'DECLINED';
}

export class UpdateDriverProfileDto {
  @ApiPropertyOptional({ example: 'Ramesh Kumar' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  displayName?: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'driver@kidt-auto.example' })
  @IsOptional()
  @IsString()
  email?: string;

  @ApiPropertyOptional({ example: '+91 98765 00011' })
  @IsOptional()
  @IsString()
  emergencyContact?: string;

  @ApiPropertyOptional({ example: 'English' })
  @IsOptional()
  @IsString()
  preferredLanguage?: string;
}

export class SubmitDriverKycDto {
  @ApiProperty({ example: 'KA01-20190045128' })
  @IsString()
  @MinLength(4)
  licenseNumber!: string;

  @ApiPropertyOptional({ example: 'XXXX-XXXX-4821' })
  @IsOptional()
  @IsString()
  aadhaarMasked?: string;

  @ApiPropertyOptional({ example: 'ABCDE1234F' })
  @IsOptional()
  @IsString()
  panNumber?: string;

  @ApiPropertyOptional({ example: '12/2029' })
  @IsOptional()
  @IsString()
  licenseExpiry?: string;
}

export class StudentTripSummaryInputDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  childId?: string;

  @ApiProperty({ example: 'Aarav Sharma' })
  @IsString()
  childName!: string;

  @ApiPropertyOptional({ example: 'KID-001' })
  @IsOptional()
  @IsString()
  childCode?: string;

  @ApiPropertyOptional({ example: 'Maple Residency Gate' })
  @IsOptional()
  @IsString()
  stopName?: string;

  @ApiProperty({ enum: ['PICKUP', 'DROP'] })
  @IsIn(['PICKUP', 'DROP'])
  eventType!: 'PICKUP' | 'DROP';

  @ApiPropertyOptional({ enum: ['ID_SCAN', 'LIST_CHECK', 'PENDING'] })
  @IsOptional()
  @IsIn(['ID_SCAN', 'LIST_CHECK', 'PENDING'])
  onboardType?: 'ID_SCAN' | 'LIST_CHECK' | 'PENDING';

  @ApiProperty({ enum: ['COMPLETED', 'PENDING', 'MISSED'] })
  @IsIn(['COMPLETED', 'PENDING', 'MISSED'])
  status!: 'COMPLETED' | 'PENDING' | 'MISSED';

  @ApiPropertyOptional({ example: '7:46 AM' })
  @IsOptional()
  @IsString()
  timeLabel?: string;

  @ApiPropertyOptional({ example: 'Maple Residency Gate' })
  @IsOptional()
  @IsString()
  pickupLocation?: string;

  @ApiPropertyOptional({ example: 'Campus Main Gate' })
  @IsOptional()
  @IsString()
  dropLocation?: string;

  @ApiPropertyOptional({ example: '7:46 AM' })
  @IsOptional()
  @IsString()
  pickupTime?: string;

  @ApiPropertyOptional({ example: '8:15 AM' })
  @IsOptional()
  @IsString()
  dropTime?: string;

  @ApiPropertyOptional({ example: 12.9718 })
  @IsOptional()
  @IsLatitude()
  pickupRecordedLat?: number;

  @ApiPropertyOptional({ example: 77.5948 })
  @IsOptional()
  @IsLongitude()
  pickupRecordedLng?: number;

  @ApiPropertyOptional({ example: 12.9815 })
  @IsOptional()
  @IsLatitude()
  dropRecordedLat?: number;

  @ApiPropertyOptional({ example: 77.6042 })
  @IsOptional()
  @IsLongitude()
  dropRecordedLng?: number;
}

export class CompleteRecurringRideDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalKids?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  handledKids?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalStops?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  completedStops?: number;

  @ApiPropertyOptional({ type: [StudentTripSummaryInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StudentTripSummaryInputDto)
  studentSummaries?: StudentTripSummaryInputDto[];
}
