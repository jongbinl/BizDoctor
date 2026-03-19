import { BusinessProfile } from "@prisma/client";
import { BusinessIndustry, BusinessStage } from "./diagnosis.types";

const SUPPORTED_INDUSTRIES: BusinessIndustry[] = [
  "ecommerce",
  "food_beverage",
  "coaching_consulting",
  "content_creator",
  "freelancer_service",
  "education",
  "saas",
  "general_service",
];

export function toSupportedIndustry(industry: string): BusinessIndustry {
  if (SUPPORTED_INDUSTRIES.includes(industry as BusinessIndustry)) {
    return industry as BusinessIndustry;
  }

  return "general_service";
}

export function toSupportedStage(stage: BusinessProfile["businessStage"]): BusinessStage {
  return stage;
}
