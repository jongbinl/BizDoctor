import { Injectable, NotFoundException } from "@nestjs/common";
import { ActionPriority, ActionSource, ActionStatus, Prisma } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { OpenAiService } from "../openai/openai.service";

type AnswerValue = { text: string; json: unknown };
type AnswerMap = Record<string, AnswerValue>;

type NormalizedProfile = {
  businessName: string;
  businessStage: string;
  industry: string;
  businessModel: string;
  targetCustomer: {
    primarySegment: string;
    clarityScore: number;
  };
  offer: {
    summary: string;
    clarityScore: number;
    differentiationScore: number;
    positioning: string;
  };
  revenue: {
    monthlyRevenueRange: string;
    marginHealth: string;
    pricingConfidence: string;
    repeatCustomerPattern: string;
    salesState: string;
  };
  marketing: {
    channels: string[];
    leadFlowStrength: string;
    conversionStrength: string;
    primaryChannel: string;
  };
  operations: {
    teamSize: number;
    founderDependency: string;
    deliveryModel: string;
    systemsStack: string;
    automationLevel: string;
  };
  brand: {
    positioningClarity: string;
    trustSignalStrength: string;
  };
  growth: {
    primaryGoal: string;
    mainConstraints: string[];
    mainBottleneck: string;
    stageReadiness: string;
  };
  signals: {
    customerClarity: string;
    offerStrength: string;
    revenueHealth: string;
    marketingHealth: string;
    operationsHealth: string;
    brandStrength: string;
  };
};

type Scorecard = {
  customerClarity: number;
  offerStrength: number;
  revenueModel: number;
  marketingEfficiency: number;
  operationsSystem: number;
  brandClarity: number;
  growthReadiness: number;
};

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openAiService: OpenAiService,
  ) {}

  async generateForSession(diagnosisSessionId: string) {
    const session = await this.prisma.diagnosisSession.findUnique({
      where: { id: diagnosisSessionId },
      include: {
        businessProfile: true,
        diagnosisAnswers: true,
      },
    });

    if (!session) {
      throw new NotFoundException("Diagnosis session not found.");
    }

    const answers = this.indexAnswers(session.diagnosisAnswers);
    const normalizedProfile = this.buildNormalizedProfile(session.businessProfile, answers);
    const scorecard = this.buildScorecard(normalizedProfile);
    const summary = this.buildSummary(normalizedProfile, scorecard);
    const strengths = this.buildStrengths(normalizedProfile, scorecard);
    const issues = this.buildIssues(normalizedProfile, scorecard);
    const sevenDayPlan = this.buildSevenDayPlan(normalizedProfile, issues);
    const thirtyDayPlan = this.buildThirtyDayPlan(normalizedProfile, issues);
    const kpis = this.buildKpis(normalizedProfile, scorecard);
    const llmReport = await this.openAiService.generateDiagnosisReport({
      normalizedProfile: normalizedProfile as unknown as Record<string, unknown>,
      scorecard: scorecard as unknown as Record<string, unknown>,
      draft: {
        summary,
        strengths,
        criticalIssues: issues,
        sevenDayPlan,
        thirtyDayPlan,
        kpiRecommendations: kpis,
      },
    });
    const finalSummary = llmReport?.summary?.trim() || summary;
    const finalStrengths =
      llmReport?.strengths?.filter((item) => typeof item === "string" && item.trim()).slice(0, 3) ||
      strengths;
    const finalIssues =
      llmReport?.criticalIssues
        ?.filter((item) => typeof item === "string" && item.trim())
        .slice(0, 3) || issues;
    const finalSevenDayPlan = this.normalizeSevenDayPlan(llmReport?.sevenDayPlan, sevenDayPlan);
    const finalThirtyDayPlan = this.normalizeThirtyDayPlan(
      llmReport?.thirtyDayPlan,
      thirtyDayPlan,
    );
    const finalKpis = this.normalizeKpis(llmReport?.kpiRecommendations, kpis);

    const snapshot = await this.prisma.diagnosisSnapshot.upsert({
      where: { diagnosisSessionId },
      create: {
        diagnosisSessionId,
        normalizedProfile: normalizedProfile as Prisma.InputJsonValue,
        scoringInput: scorecard as Prisma.InputJsonValue,
      },
      update: {
        normalizedProfile: normalizedProfile as Prisma.InputJsonValue,
        scoringInput: scorecard as Prisma.InputJsonValue,
      },
    });

    const existingReport = await this.prisma.analysisReport.findFirst({
      where: { diagnosisSessionId },
    });

    const report = existingReport
      ? await this.prisma.analysisReport.update({
          where: { id: existingReport.id },
          data: {
            snapshotSummary: finalSummary,
            strengths: finalStrengths as Prisma.InputJsonValue,
            criticalIssues: finalIssues as Prisma.InputJsonValue,
            sevenDayPlan: finalSevenDayPlan as Prisma.InputJsonValue,
            thirtyDayPlan: finalThirtyDayPlan as Prisma.InputJsonValue,
            kpiRecommendations: finalKpis as Prisma.InputJsonValue,
            scorecard: scorecard as Prisma.InputJsonValue,
          },
        })
      : await this.prisma.analysisReport.create({
          data: {
            diagnosisSessionId,
            businessProfileId: session.businessProfileId,
            snapshotSummary: finalSummary,
            strengths: finalStrengths as Prisma.InputJsonValue,
            criticalIssues: finalIssues as Prisma.InputJsonValue,
            sevenDayPlan: finalSevenDayPlan as Prisma.InputJsonValue,
            thirtyDayPlan: finalThirtyDayPlan as Prisma.InputJsonValue,
            kpiRecommendations: finalKpis as Prisma.InputJsonValue,
            scorecard: scorecard as Prisma.InputJsonValue,
          },
        });

    await this.prisma.actionItem.deleteMany({
      where: { analysisReportId: report.id, source: ActionSource.ai_generated },
    });

    if (finalSevenDayPlan.length > 0) {
      await this.prisma.actionItem.createMany({
        data: finalSevenDayPlan.map((item) => ({
          userId: session.userId,
          businessProfileId: session.businessProfileId,
          analysisReportId: report.id,
          title: item.title,
          description: item.description,
          priority: item.priority === "medium" ? ActionPriority.medium : ActionPriority.high,
          timelineDays: 7,
          status: ActionStatus.pending,
          source: ActionSource.ai_generated,
        })),
      });
    }

    return {
      snapshot,
      report,
    };
  }

  async findOne(userId: string, id: string) {
    const report = await this.prisma.analysisReport.findUnique({
      where: { id },
      include: {
        businessProfile: true,
      },
    });

    if (!report || report.businessProfile.userId !== userId) {
      throw new NotFoundException("Report not found.");
    }

    const { businessProfile, ...safeReport } = report;
    return safeReport;
  }

  async latestForBusiness(userId: string, businessProfileId: string) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id: businessProfileId },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Latest report not found.");
    }

    const report = await this.prisma.analysisReport.findFirst({
      where: { businessProfileId },
      orderBy: { createdAt: "desc" },
    });

    if (!report) {
      throw new NotFoundException("Latest report not found.");
    }

    return report;
  }

  private indexAnswers(
    answers: Array<{ questionKey: string; answerText: string; answerJson: unknown }>,
  ): AnswerMap {
    return Object.fromEntries(
      answers.map((answer) => [answer.questionKey, { text: answer.answerText, json: answer.answerJson }]),
    );
  }

  private buildNormalizedProfile(
    businessProfile: {
      industry: string;
      businessStage: string;
      monthlyRevenueRange: string;
      teamSize: number;
      primaryGoal: string;
      businessName: string;
    },
    answers: AnswerMap,
  ): NormalizedProfile {
    const targetCustomer = this.readText(answers, "target_customer");
    const businessSummary = this.readText(answers, "business_summary");
    const businessModel = this.readText(answers, "business_model", businessSummary);
    const bottleneck = this.readText(answers, "current_bottleneck");
    const differentiation = this.readText(answers, "offer_differentiation");
    const authoritySignal = this.readText(answers, "authority_signal");
    const channels = this.readArray(answers, "acquisition_channels");
    const leadFlow = this.readChoice(answers, "lead_volume", "unknown");
    const salesState = this.readChoice(answers, "monthly_sales_state", "unknown");
    const marginHealth = this.readChoice(answers, "margin_health", "unclear");
    const pricingConfidence = this.readChoice(answers, "pricing_confidence", "medium");
    const repeatCustomerPattern = this.readChoice(answers, "repeat_purchase_rate", "unknown");
    const conversionStrength =
      this.readChoice(answers, "consultation_conversion") ||
      this.readChoice(answers, "closing_rate") ||
      this.readText(answers, "conversion_process", "unknown");
    const founderDependency = this.readChoice(
      answers,
      "team_dependency",
      businessProfile.teamSize === 1 ? "fully_dependent" : "mostly_dependent",
    );
    const deliveryModel =
      this.readText(answers, "service_delivery_friction") ||
      this.readText(answers, "delivery_process") ||
      this.readText(answers, "operational_bottleneck");
    const systemsStack = this.readText(answers, "systems_stack");

    const customerClarityScore = this.scoreCustomerClarity(targetCustomer);
    const differentiationScore = this.scoreDifferentiation(differentiation, businessSummary);
    const offerClarityScore = this.scoreOfferClarity(businessSummary, differentiation);
    const trustSignalStrength = authoritySignal ? "medium" : "low";
    const automationLevel = systemsStack
      ? "medium"
      : businessProfile.teamSize > 1
        ? "medium"
        : "low";

    const signals = {
      customerClarity: customerClarityScore >= 4 ? "strong" : customerClarityScore >= 3 ? "medium" : "weak",
      offerStrength:
        offerClarityScore >= 4 && differentiationScore >= 4
          ? "strong"
          : offerClarityScore >= 3
            ? "medium"
            : "weak",
      revenueHealth: this.classifyRevenueHealth(marginHealth, pricingConfidence, salesState),
      marketingHealth: this.classifyMarketingHealth(channels, leadFlow, conversionStrength),
      operationsHealth: this.classifyOperationsHealth(founderDependency, automationLevel, deliveryModel),
      brandStrength:
        differentiationScore >= 4 || trustSignalStrength === "medium" ? "medium" : "weak",
    };

    return {
      businessName: businessProfile.businessName,
      businessStage: businessProfile.businessStage,
      industry: businessProfile.industry,
      businessModel,
      targetCustomer: {
        primarySegment: targetCustomer,
        clarityScore: customerClarityScore,
      },
      offer: {
        summary: businessSummary,
        clarityScore: offerClarityScore,
        differentiationScore,
        positioning: differentiation,
      },
      revenue: {
        monthlyRevenueRange: businessProfile.monthlyRevenueRange,
        marginHealth,
        pricingConfidence,
        repeatCustomerPattern,
        salesState,
      },
      marketing: {
        channels,
        leadFlowStrength: leadFlow,
        conversionStrength,
        primaryChannel: channels[0] ?? "unknown",
      },
      operations: {
        teamSize: businessProfile.teamSize,
        founderDependency,
        deliveryModel,
        systemsStack,
        automationLevel,
      },
      brand: {
        positioningClarity: differentiationScore >= 4 ? "clear" : "unclear",
        trustSignalStrength,
      },
      growth: {
        primaryGoal: this.readText(answers, "primary_goal_detail", businessProfile.primaryGoal),
        mainConstraints: [bottleneck, this.readText(answers, "scaling_constraint")].filter(Boolean),
        mainBottleneck: bottleneck,
        stageReadiness: this.classifyStageReadiness(businessProfile.businessStage, signals),
      },
      signals,
    };
  }

  private buildScorecard(profile: NormalizedProfile): Scorecard {
    const revenueModel =
      profile.signals.revenueHealth === "strong"
        ? 4
        : profile.signals.revenueHealth === "medium"
          ? 3
          : 2;
    const marketingEfficiency =
      profile.signals.marketingHealth === "strong"
        ? 4
        : profile.signals.marketingHealth === "medium"
          ? 3
          : 2;
    const operationsSystem =
      profile.signals.operationsHealth === "strong"
        ? 4
        : profile.signals.operationsHealth === "medium"
          ? 3
          : 2;
    const brandClarity =
      profile.signals.brandStrength === "strong"
        ? 4
        : profile.signals.brandStrength === "medium"
          ? 3
          : 2;
    const growthReadiness =
      profile.growth.stageReadiness === "strong"
        ? 4
        : profile.growth.stageReadiness === "medium"
          ? 3
          : 2;

    return {
      customerClarity: profile.targetCustomer.clarityScore,
      offerStrength: Math.round((profile.offer.clarityScore + profile.offer.differentiationScore) / 2),
      revenueModel,
      marketingEfficiency,
      operationsSystem,
      brandClarity,
      growthReadiness,
    };
  }

  private buildSummary(profile: NormalizedProfile, scorecard: Scorecard) {
    const weakest = this.findWeakestCategory(scorecard);
    const strongest = this.findStrongestCategory(scorecard);

    return `${profile.businessName} is currently in ${profile.businessStage} stage within ${profile.industry}. The strongest area right now is ${strongest.label} (${strongest.score}/5), while the biggest constraint sits in ${weakest.label} (${weakest.score}/5). Main bottleneck: ${profile.growth.mainBottleneck || "still under-defined"}.`;
  }

  private buildStrengths(profile: NormalizedProfile, scorecard: Scorecard) {
    const strengths: string[] = [];

    if (scorecard.customerClarity >= 3) {
      strengths.push("Customer targeting is clear enough to support tighter messaging and positioning.");
    }
    if (profile.marketing.channels.length > 0) {
      strengths.push(`The business already has active demand channels through ${profile.marketing.channels.join(", ")}.`);
    }
    if (scorecard.offerStrength >= 3) {
      strengths.push("The offer is defined well enough to refine conversion instead of rebuilding from zero.");
    }
    if (profile.growth.primaryGoal) {
      strengths.push("The next 90-day goal is explicit, which makes prioritization more practical.");
    }

    return strengths.slice(0, 3);
  }

  private buildIssues(profile: NormalizedProfile, scorecard: Scorecard) {
    const issues: string[] = [];

    if (scorecard.customerClarity <= 2) {
      issues.push("Customer definition is still too broad, which weakens messaging and offer precision.");
    }
    if (scorecard.offerStrength <= 2) {
      issues.push("The offer is not differentiated enough yet, which makes conversion and pricing harder.");
    }
    if (scorecard.marketingEfficiency <= 2 || profile.marketing.channels.length > 1) {
      issues.push("Acquisition exists, but the path from channel to conversion is not focused enough.");
    }
    if (scorecard.operationsSystem <= 2) {
      issues.push("The business is still too dependent on manual founder effort and light systems.");
    }
    if (scorecard.revenueModel <= 2) {
      issues.push("Profitability and revenue quality are not strong enough for confident growth decisions.");
    }

    return issues.slice(0, 3);
  }

  private buildSevenDayPlan(profile: NormalizedProfile, issues: string[]) {
    const plan: Array<{ title: string; description: string; priority: "high" | "medium" }> = [];

    if (issues.some((issue) => issue.includes("Customer definition"))) {
      plan.push({
        title: "Define one ideal customer profile",
        description: "Write one narrow customer segment, the pain they feel, and the result they want.",
        priority: "high",
      });
    }

    if (issues.some((issue) => issue.includes("offer"))) {
      plan.push({
        title: "Rewrite the core offer statement",
        description: "Describe the offer in one sentence with audience, problem, outcome, and delivery format.",
        priority: "high",
      });
    }

    plan.push({
      title: "Map the lead-to-sale path",
      description: `Document the exact steps a prospect takes from ${profile.marketing.primaryChannel} to becoming a client.`,
      priority: "high",
    });

    if (issues.some((issue) => issue.includes("Profitability"))) {
      plan.push({
        title: "Audit pricing and margin pressure",
        description: "List the major cost drivers and compare them against current pricing confidence.",
        priority: "high",
      });
    } else {
      plan.push({
        title: "List the top 3 manual bottlenecks",
        description: "Identify the tasks that consume the most founder time and rank them by weekly cost.",
        priority: "medium",
      });
    }

    return plan.slice(0, 3);
  }

  private buildThirtyDayPlan(profile: NormalizedProfile, issues: string[]) {
    const plan = [
      {
        title: "Strengthen the primary conversion path",
        description: `Improve message, proof, and CTA for the main acquisition channel: ${profile.marketing.primaryChannel}.`,
      },
      {
        title: "Introduce one operating system",
        description: "Set up a simple CRM, tracker, or SOP so the business depends less on memory and manual follow-up.",
      },
      {
        title: "Run a weekly KPI review",
        description: "Track lead flow, conversion, and revenue quality every week for the next month.",
      },
    ];

    if (issues.some((issue) => issue.includes("offer"))) {
      plan[0] = {
        title: "Tighten positioning and offer packaging",
        description: "Refine the niche, promise, and pricing so the business becomes easier to understand and buy from.",
      };
    }

    return plan;
  }

  private buildKpis(profile: NormalizedProfile, scorecard: Scorecard) {
    const kpis = [
      { name: "Lead Volume", reason: "Measures top-of-funnel consistency." },
      { name: "Conversion Rate", reason: "Shows whether attention is turning into revenue." },
    ];

    if (scorecard.revenueModel <= 3) {
      kpis.push({
        name: "Gross Margin",
        reason: "Improves visibility into whether growth is actually profitable.",
      });
    }

    kpis.push(
      profile.revenue.repeatCustomerPattern !== "unknown"
        ? {
            name: "Repeat Purchase Rate",
            reason: "Shows whether customers come back after the first transaction.",
          }
        : {
            name: "Average Revenue per Client",
            reason: "Tracks value captured from each client or buyer over time.",
          },
    );

    if (profile.operations.teamSize === 1) {
      kpis.push({
        name: "Founder Hours on Repetitive Work",
        reason: "Makes operational drag visible before it blocks growth further.",
      });
    }

    return kpis;
  }

  private normalizeSevenDayPlan(
    llmPlan:
      | Array<{ title?: unknown; description?: unknown; priority?: unknown }>
      | undefined,
    fallback: Array<{ title: string; description: string; priority: "high" | "medium" }>,
  ) {
    if (!Array.isArray(llmPlan) || llmPlan.length === 0) {
      return fallback;
    }

    const normalized = llmPlan
      .map((item) => ({
        title: typeof item.title === "string" ? item.title.trim() : "",
        description: typeof item.description === "string" ? item.description.trim() : "",
        priority: item.priority === "medium" ? "medium" : "high",
      }))
      .filter((item) => item.title && item.description)
      .slice(0, 3);

    return normalized.length > 0 ? normalized : fallback;
  }

  private normalizeThirtyDayPlan(
    llmPlan: Array<{ title?: unknown; description?: unknown }> | undefined,
    fallback: Array<{ title: string; description: string }>,
  ) {
    if (!Array.isArray(llmPlan) || llmPlan.length === 0) {
      return fallback;
    }

    const normalized = llmPlan
      .map((item) => ({
        title: typeof item.title === "string" ? item.title.trim() : "",
        description: typeof item.description === "string" ? item.description.trim() : "",
      }))
      .filter((item) => item.title && item.description)
      .slice(0, 3);

    return normalized.length > 0 ? normalized : fallback;
  }

  private normalizeKpis(
    llmKpis: Array<{ name?: unknown; reason?: unknown }> | undefined,
    fallback: Array<{ name: string; reason: string }>,
  ) {
    if (!Array.isArray(llmKpis) || llmKpis.length === 0) {
      return fallback;
    }

    const normalized = llmKpis
      .map((item) => ({
        name: typeof item.name === "string" ? item.name.trim() : "",
        reason: typeof item.reason === "string" ? item.reason.trim() : "",
      }))
      .filter((item) => item.name && item.reason)
      .slice(0, 5);

    return normalized.length > 0 ? normalized : fallback;
  }

  private scoreCustomerClarity(text: string) {
    if (!text) {
      return 1;
    }

    if (text.length >= 40 && !this.isBroadAudience(text)) {
      return 4;
    }

    if (text.length >= 18) {
      return 3;
    }

    return 2;
  }

  private scoreDifferentiation(positioning: string, summary: string) {
    const source = `${positioning} ${summary}`.toLowerCase();

    if (!source.trim()) {
      return 1;
    }

    if (/(because|instead|unlike|specialize|specialise|only|faster|better|premium|niche)/.test(source)) {
      return 4;
    }

    if (source.length > 40) {
      return 3;
    }

    return 2;
  }

  private scoreOfferClarity(summary: string, positioning: string) {
    const source = `${summary} ${positioning}`.trim();

    if (!source) {
      return 1;
    }

    if (summary.length > 35 && positioning.length > 20) {
      return 4;
    }

    if (summary.length > 20) {
      return 3;
    }

    return 2;
  }

  private classifyRevenueHealth(marginHealth: string, pricingConfidence: string, salesState: string) {
    if (
      (marginHealth === "strong" || marginHealth === "acceptable") &&
      (pricingConfidence === "high" || pricingConfidence === "medium") &&
      (salesState === "stable_but_low" || salesState === "growing" || salesState === "unknown")
    ) {
      return "strong";
    }

    if (marginHealth === "low" || pricingConfidence === "very_low" || pricingConfidence === "low") {
      return "weak";
    }

    return "medium";
  }

  private classifyMarketingHealth(channels: string[], leadFlow: string, conversionStrength: string) {
    if (
      channels.length === 1 &&
      (leadFlow === "enough" || leadFlow === "more_than_enough") &&
      /high|medium/.test(conversionStrength)
    ) {
      return "strong";
    }

    if (
      channels.length === 0 ||
      leadFlow === "far_too_low" ||
      /low|not_tracking|unknown/.test(conversionStrength)
    ) {
      return "weak";
    }

    return "medium";
  }

  private classifyOperationsHealth(founderDependency: string, automationLevel: string, deliveryModel: string) {
    if (
      /mostly_systemized|partially_systemized/.test(founderDependency) &&
      automationLevel === "medium"
    ) {
      return "strong";
    }

    if (
      /fully_dependent|mostly_dependent/.test(founderDependency) &&
      automationLevel === "low" &&
      !deliveryModel
    ) {
      return "weak";
    }

    return "medium";
  }

  private classifyStageReadiness(
    businessStage: string,
    signals: NormalizedProfile["signals"],
  ) {
    const weakCount = Object.values(signals).filter((value) => value === "weak").length;

    if (businessStage === "idea") {
      return weakCount <= 2 ? "medium" : "weak";
    }

    if (businessStage === "growth_stage") {
      return weakCount <= 1 ? "strong" : weakCount <= 3 ? "medium" : "weak";
    }

    return weakCount <= 2 ? "medium" : "weak";
  }

  private findWeakestCategory(scorecard: Scorecard) {
    const entries = Object.entries(scorecard).map(([key, score]) => ({
      key,
      score,
      label: this.humanizeKey(key),
    }));

    return entries.sort((a, b) => a.score - b.score)[0];
  }

  private findStrongestCategory(scorecard: Scorecard) {
    const entries = Object.entries(scorecard).map(([key, score]) => ({
      key,
      score,
      label: this.humanizeKey(key),
    }));

    return entries.sort((a, b) => b.score - a.score)[0];
  }

  private humanizeKey(key: string) {
    return key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());
  }

  private isBroadAudience(text: string) {
    return /(everyone|anyone|all businesses|small businesses|business owners|general public)/i.test(
      text,
    );
  }

  private readText(answers: AnswerMap, key: string, fallback = "") {
    return answers[key]?.text?.trim() || fallback;
  }

  private readChoice(answers: AnswerMap, key: string, fallback = "") {
    return answers[key]?.text?.trim() || fallback;
  }

  private readArray(answers: AnswerMap, key: string) {
    const answer = answers[key];

    if (!answer) {
      return [];
    }

    if (
      typeof answer.json === "object" &&
      answer.json !== null &&
      "values" in answer.json &&
      Array.isArray((answer.json as { values?: unknown[] }).values)
    ) {
      return (answer.json as { values: unknown[] }).values.filter(
        (item): item is string => typeof item === "string",
      );
    }

    return answer.text
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
}
