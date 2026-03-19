export type IndustryOption = {
  value: string;
  label: string;
  keywords: string[];
};

export const INDUSTRY_OPTIONS: IndustryOption[] = [
  { value: "ecommerce", label: "Ecommerce", keywords: ["shop", "online store", "retail", "d2c"] },
  { value: "marketplace", label: "Marketplace", keywords: ["platform", "buyers", "sellers"] },
  { value: "retail_store", label: "Retail Store", keywords: ["offline retail", "storefront"] },
  { value: "food_beverage", label: "Food & Beverage", keywords: ["restaurant", "cafe", "bakery", "drink"] },
  { value: "restaurant", label: "Restaurant", keywords: ["dining", "food service"] },
  { value: "cafe", label: "Cafe", keywords: ["coffee", "beverage"] },
  { value: "bakery", label: "Bakery", keywords: ["pastry", "dessert"] },
  { value: "hospitality", label: "Hospitality", keywords: ["hotel", "lodging", "travel"] },
  { value: "coaching_consulting", label: "Coaching & Consulting", keywords: ["advisor", "coach", "consultant"] },
  { value: "agency", label: "Agency", keywords: ["marketing agency", "creative agency", "service firm"] },
  { value: "freelancer_service", label: "Freelancer Service", keywords: ["independent", "contractor", "solo service"] },
  { value: "legal_service", label: "Legal Service", keywords: ["law", "attorney", "legal"] },
  { value: "accounting_finance", label: "Accounting & Finance", keywords: ["bookkeeping", "tax", "cfo", "finance"] },
  { value: "real_estate", label: "Real Estate", keywords: ["property", "broker", "agent"] },
  { value: "health_wellness", label: "Health & Wellness", keywords: ["fitness", "clinic", "wellness"] },
  { value: "beauty_personal_care", label: "Beauty & Personal Care", keywords: ["salon", "spa", "cosmetics"] },
  { value: "education", label: "Education", keywords: ["teaching", "course", "training"] },
  { value: "online_course", label: "Online Course", keywords: ["course creator", "digital education"] },
  { value: "tutoring", label: "Tutoring", keywords: ["teacher", "students", "lessons"] },
  { value: "community_membership", label: "Community / Membership", keywords: ["membership", "community", "subscription"] },
  { value: "content_creator", label: "Content Creator", keywords: ["creator", "youtube", "instagram", "media"] },
  { value: "media_production", label: "Media Production", keywords: ["podcast", "video", "production"] },
  { value: "newsletter_media", label: "Newsletter / Media", keywords: ["newsletter", "audience", "publishing"] },
  { value: "saas", label: "SaaS", keywords: ["software", "subscription software", "app"] },
  { value: "mobile_app", label: "Mobile App", keywords: ["app", "ios", "android"] },
  { value: "ai_product", label: "AI Product", keywords: ["artificial intelligence", "agent", "model"] },
  { value: "software_service", label: "Software Service", keywords: ["b2b software", "tool"] },
  { value: "professional_service", label: "Professional Service", keywords: ["service business", "expert service"] },
  { value: "home_service", label: "Home Service", keywords: ["cleaning", "repair", "maintenance"] },
  { value: "local_service", label: "Local Service", keywords: ["local business", "nearby", "service"] },
  { value: "event_business", label: "Event Business", keywords: ["event", "wedding", "conference"] },
  { value: "nonprofit", label: "Nonprofit", keywords: ["charity", "social impact", "ngo"] },
  { value: "manufacturing", label: "Manufacturing", keywords: ["factory", "production", "goods"] },
  { value: "logistics", label: "Logistics", keywords: ["delivery", "shipping", "supply chain"] },
  { value: "construction", label: "Construction", keywords: ["builder", "contractor", "building"] },
  { value: "healthcare", label: "Healthcare", keywords: ["medical", "clinic", "patient"] },
  { value: "general_service", label: "General Service", keywords: ["general", "other", "service"] },
];

export function getIndustryLabel(value: string) {
  return INDUSTRY_OPTIONS.find((option) => option.value === value)?.label ?? value;
}
