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
}
