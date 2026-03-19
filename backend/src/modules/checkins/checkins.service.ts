import { Injectable, NotFoundException } from "@nestjs/common";
import { ActionItem, ActionStatus, DailyTrackingEntry, Prisma, WeeklyStatus } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { OpenAiService } from "../openai/openai.service";
import {
  CreateWeeklyCheckinDto,
  GenerateWeeklyProgressReviewDto,
} from "./checkins.dto";

@Injectable()
export class CheckinsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openAiService: OpenAiService,
  ) {}

  async create(userId: string, body: CreateWeeklyCheckinDto) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id: body.businessProfileId },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    return this.prisma.weeklyCheckin.create({
      data: {
        userId,
        businessProfileId: body.businessProfileId,
        weekStartDate: new Date(body.weekStartDate),
        wins: body.wins,
        blockers: body.blockers,
        metricsJson: body.metricsJson as Prisma.InputJsonValue | undefined,
        overallStatus: body.overallStatus ?? WeeklyStatus.on_track,
      },
    });
  }

  async list(userId: string, businessProfileId: string) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id: businessProfileId },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    return this.prisma.weeklyCheckin.findMany({
      where: { businessProfileId },
      orderBy: { weekStartDate: "desc" },
    });
  }

  async generateReview(userId: string, body: GenerateWeeklyProgressReviewDto) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id: body.businessProfileId },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    const latestReport = await this.prisma.analysisReport.findFirst({
      where: { businessProfileId: body.businessProfileId },
      orderBy: { createdAt: "desc" },
    });

    const weeklyCheckin = body.weeklyCheckinId
      ? await this.prisma.weeklyCheckin.findUnique({
          where: { id: body.weeklyCheckinId },
        })
      : await this.prisma.weeklyCheckin.findFirst({
          where: { businessProfileId: body.businessProfileId },
          orderBy: { weekStartDate: "desc" },
        });

    if (!weeklyCheckin || weeklyCheckin.userId !== userId) {
      throw new NotFoundException("Weekly check-in not found.");
    }

    const actionItems = await this.prisma.actionItem.findMany({
      where: { businessProfileId: body.businessProfileId },
      orderBy: { createdAt: "desc" },
      take: 12,
    });

    const completedCount = actionItems.filter(
      (item: ActionItem) => item.status === ActionStatus.completed,
    ).length;
    const openCount = actionItems.length - completedCount;
    const statusLabel = weeklyCheckin.overallStatus.replace("_", " ");
    const trackingEntries = await this.prisma.dailyTrackingEntry.findMany({
      where: { businessProfileId: body.businessProfileId },
      orderBy: { entryDate: "desc" },
      take: 7,
    });
    const trackingTotals = trackingEntries.reduce(
      (
        acc: {
          revenue: number;
          leads: number;
          sales: number;
          visitors: number;
          bookedCalls: number;
          adSpend: number;
        },
        entry: DailyTrackingEntry,
      ) => {
        acc.revenue += Number(entry.revenue ?? 0);
        acc.leads += entry.leadCount ?? 0;
        acc.sales += entry.salesCount ?? 0;
        acc.visitors += entry.visitorCount ?? 0;
        acc.bookedCalls += entry.bookedCallsCount ?? 0;
        acc.adSpend += Number(entry.adSpend ?? 0);
        return acc;
      },
      { revenue: 0, leads: 0, sales: 0, visitors: 0, bookedCalls: 0, adSpend: 0 },
    );

    const fallback = {
      summary: `${business.businessName} is currently ${statusLabel}. This week showed ${weeklyCheckin.wins ? "visible progress" : "limited documented wins"}, while the main blocker remains ${weeklyCheckin.blockers || "under-defined"}. Revenue tracked: $${trackingTotals.revenue.toLocaleString()}, leads: ${trackingTotals.leads}, sales: ${trackingTotals.sales}.`,
      bottleneckShift:
        weeklyCheckin.blockers ||
        "The main bottleneck still appears to be inconsistent execution and weak systemization.",
      nextWeekPriorities: [
        "Finish the highest-priority pending action item.",
        "Create one tighter operating rhythm for lead follow-up or delivery.",
        "Review weekly KPIs before changing channels or offers.",
      ],
      actionSummary: {
        total: actionItems.length,
        completed: completedCount,
        open: openCount,
      },
    };

    const llmReview = await this.openAiService.generateWeeklyProgressReview({
      businessProfile: {
        businessName: business.businessName,
        industry: business.industry,
        businessStage: business.businessStage,
        primaryGoal: business.primaryGoal,
      },
      latestReport: latestReport
        ? {
            snapshotSummary: latestReport.snapshotSummary,
            criticalIssues: latestReport.criticalIssues,
            sevenDayPlan: latestReport.sevenDayPlan,
            kpiRecommendations: latestReport.kpiRecommendations,
          }
        : null,
      weeklyCheckin: {
        weekStartDate: weeklyCheckin.weekStartDate,
        wins: weeklyCheckin.wins,
        blockers: weeklyCheckin.blockers,
        metricsJson: {
          ...(typeof weeklyCheckin.metricsJson === "object" && weeklyCheckin.metricsJson !== null
            ? weeklyCheckin.metricsJson
            : {}),
          trackedRevenue: trackingTotals.revenue,
          trackedLeads: trackingTotals.leads,
          trackedSales: trackingTotals.sales,
          trackedVisitors: trackingTotals.visitors,
          trackedBookedCalls: trackingTotals.bookedCalls,
          trackedAdSpend: trackingTotals.adSpend,
        },
        overallStatus: weeklyCheckin.overallStatus,
      },
      actionItems: actionItems.map((item) => ({
        title: item.title,
        status: item.status,
        priority: item.priority,
        timelineDays: item.timelineDays,
      })),
      fallback,
    });

    return {
      businessProfileId: body.businessProfileId,
      weeklyCheckinId: weeklyCheckin.id,
      summary: llmReview?.summary ?? fallback.summary,
      bottleneckShift: llmReview?.bottleneckShift ?? fallback.bottleneckShift,
      nextWeekPriorities:
        llmReview?.nextWeekPriorities?.slice(0, 3) ?? fallback.nextWeekPriorities,
      actionSummary: fallback.actionSummary,
      source: llmReview ? "llm" : "rule_based_fallback",
    };
  }
}
