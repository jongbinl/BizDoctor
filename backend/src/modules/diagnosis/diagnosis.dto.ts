import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from "class-validator";

export class CreateDiagnosisSessionDto {
  @IsString()
  businessProfileId!: string;
}

export class PreviewDiagnosisPlanDto {
  @IsString()
  @IsIn(["idea", "early_operation", "growth_stage"])
  stage!: "idea" | "early_operation" | "growth_stage";

  @IsString()
  @IsIn([
    "ecommerce",
    "food_beverage",
    "coaching_consulting",
    "content_creator",
    "freelancer_service",
    "education",
    "saas",
    "general_service",
  ])
  industry!:
    | "ecommerce"
    | "food_beverage"
    | "coaching_consulting"
    | "content_creator"
    | "freelancer_service"
    | "education"
    | "saas"
    | "general_service";

  @IsOptional()
  @IsInt()
  @Min(1)
  teamSize?: number;

  @IsOptional()
  @IsString()
  @IsIn(["low", "unclear", "acceptable", "strong"])
  marginHealth?: "low" | "unclear" | "acceptable" | "strong";

  @IsOptional()
  @IsString()
  @IsIn(["low", "medium", "high", "unknown"])
  repeatPurchaseRate?: "low" | "medium" | "high" | "unknown";

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  acquisitionChannels?: string[];
}

export class SubmitDiagnosisAnswerDto {
  @IsString()
  questionKey!: string;

  @IsString()
  answerText!: string;

  @IsOptional()
  @IsObject()
  answerJson?: Record<string, unknown>;
}

export class CompleteDiagnosisDto {
  @IsOptional()
  @IsString()
  notes?: string;
}
