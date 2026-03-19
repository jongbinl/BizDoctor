export type DiagnosisCategory =
  | "business_basics"
  | "market"
  | "offer"
  | "revenue"
  | "marketing"
  | "operations"
  | "brand"
  | "growth";

export type DiagnosisAnswerType =
  | "text"
  | "textarea"
  | "single_select"
  | "multi_select"
  | "number"
  | "currency_range"
  | "boolean";

export type BusinessStage = "idea" | "early_operation" | "growth_stage";

export type BusinessIndustry =
  | "ecommerce"
  | "food_beverage"
  | "coaching_consulting"
  | "content_creator"
  | "freelancer_service"
  | "education"
  | "saas"
  | "general_service";

export interface DiagnosisQuestion {
  questionKey: string;
  category: DiagnosisCategory;
  label: string;
  question: string;
  answerType: DiagnosisAnswerType;
  required: boolean;
  goal: string;
  mappingTarget: string;
  stageScope: BusinessStage[];
  industryScope: Array<BusinessIndustry | "all">;
  options?: Array<string | number>;
}

export interface FollowUpRule {
  sourceQuestionKey: string;
  operator: "includes" | "equals";
  value: string | number;
  nextQuestionKey: string;
  reason: string;
}
