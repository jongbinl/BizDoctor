import { Type } from "class-transformer";
import {
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from "class-validator";

export class UpsertDailyTrackingEntryDto {
  @IsString()
  businessProfileId!: string;

  @IsDateString()
  entryDate!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  revenue?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  leadCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  salesCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  visitorCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  bookedCallsCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  adSpend?: number;

  @IsOptional()
  @IsString()
  blockerNote?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
