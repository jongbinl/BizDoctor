import { IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateBusinessProfileDto {
  @IsString()
  businessName!: string;

  @IsString()
  industry!: string;

  @IsString()
  businessStage!: string;

  @IsString()
  monthlyRevenueRange!: string;

  @IsInt()
  @Min(1)
  teamSize!: number;

  @IsString()
  primaryGoal!: string;
}

export class UpdateBusinessProfileDto {
  @IsOptional()
  @IsString()
  businessName?: string;

  @IsOptional()
  @IsString()
  industry?: string;

  @IsOptional()
  @IsString()
  businessStage?: string;

  @IsOptional()
  @IsString()
  monthlyRevenueRange?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  teamSize?: number;

  @IsOptional()
  @IsString()
  primaryGoal?: string;
}
