export interface UserSignupResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
    createdAt: string;
  };
}

export interface LoginResponse {
  accessToken: string;
  user: UserRecord;
}

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  businessName: string;
  industry: string;
  businessStage: string;
  monthlyRevenueRange: string;
  teamSize: number;
  primaryGoal: string;
}

export interface ProfileUpdateResult {
  user: UserRecord;
  business: BusinessProfile | null;
}

export interface UserProfileResponse {
  user: UserRecord;
  latestBusinessProfile: BusinessProfile | null;
}

export interface DiagnosisQuestion {
  questionKey: string;
  category: string;
  label: string;
  question: string;
  answerType: "text" | "textarea" | "single_select" | "multi_select" | "number" | "currency_range" | "boolean";
  required: boolean;
  goal: string;
  mappingTarget: string;
  options?: Array<string | number>;
}

export interface DiagnosisSessionState {
  id?: string;
  sessionId?: string;
  status: string;
  currentStep?: number;
  totalQuestions: number;
  answeredCount?: number;
  nextQuestion: DiagnosisQuestion | null;
  answers?: Array<{
    id: string;
    questionKey: string;
    answerText: string;
    answerJson: unknown;
  }>;
}

export interface CompleteDiagnosisResponse {
  session: {
    id: string;
    status: string;
  };
  generated: {
    report: {
      id: string;
      businessProfileId: string;
    };
  };
}

export interface AnalysisReport {
  id: string;
  diagnosisSessionId: string;
  businessProfileId: string;
  snapshotSummary: string;
  strengths: string[];
  criticalIssues: string[];
  sevenDayPlan: Array<{ title: string; description: string }>;
  thirtyDayPlan: Array<{ title: string; description: string }>;
  kpiRecommendations: Array<{ name: string; reason: string }>;
  scorecard: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyCheckin {
  id: string;
  userId: string;
  businessProfileId: string;
  weekStartDate: string;
  wins?: string | null;
  blockers?: string | null;
  metricsJson?: Record<string, unknown> | null;
  overallStatus: "on_track" | "at_risk" | "off_track";
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyProgressReview {
  businessProfileId: string;
  weeklyCheckinId: string;
  summary: string;
  bottleneckShift: string;
  nextWeekPriorities: string[];
  actionSummary: {
    total: number;
    completed: number;
    open: number;
  };
  source: "llm" | "rule_based_fallback";
}

export interface DailyTrackingEntry {
  id: string;
  userId: string;
  businessProfileId: string;
  entryDate: string;
  revenue?: string | number | null;
  leadCount?: number | null;
  salesCount?: number | null;
  visitorCount?: number | null;
  bookedCallsCount?: number | null;
  adSpend?: string | number | null;
  blockerNote?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DailyTrackingSummary {
  businessProfileId: string;
  entryCount: number;
  last7Days: {
    revenue: number;
    leadCount: number;
    salesCount: number;
    visitorCount: number;
    bookedCallsCount: number;
    adSpend: number;
  };
  items: DailyTrackingEntry[];
}

export interface ActionItem {
  id: string;
  userId: string;
  businessProfileId: string;
  analysisReportId: string;
  title: string;
  description?: string | null;
  priority: "high" | "medium" | "low";
  timelineDays: number;
  status: "pending" | "in_progress" | "completed";
  source: "ai_generated" | "user_created";
  createdAt: string;
  updatedAt: string;
}
