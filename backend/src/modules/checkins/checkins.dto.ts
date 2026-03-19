import { IsIn, IsObject, IsOptional, IsString } from "class-validator";

export class CreateWeeklyCheckinDto {
  @IsString()
  businessProfileId!: string;

  @IsString()
  weekStartDate!: string;

  @IsOptional()
  @IsString()
  wins?: string;

  @IsOptional()
  @IsString()
  blockers?: string;

  @IsOptional()
  @IsObject()
  metricsJson?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @IsIn(["on_track", "at_risk", "off_track"])
  overallStatus?: "on_track" | "at_risk" | "off_track";
}

export class GenerateWeeklyProgressReviewDto {
  @IsString()
  businessProfileId!: string;

  @IsOptional()
  @IsString()
  weeklyCheckinId?: string;
}
