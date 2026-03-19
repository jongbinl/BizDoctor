import { Injectable, NotFoundException } from "@nestjs/common";
import { DailyTrackingEntry, Prisma } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { UpsertDailyTrackingEntryDto } from "./tracking.dto";

@Injectable()
export class TrackingService {
  constructor(private readonly prisma: PrismaService) {}

  async upsert(userId: string, body: UpsertDailyTrackingEntryDto) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id: body.businessProfileId },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    const entryDate = new Date(body.entryDate);

    return this.prisma.dailyTrackingEntry.upsert({
      where: {
        businessProfileId_entryDate: {
          businessProfileId: body.businessProfileId,
          entryDate,
        },
      },
      create: {
        userId,
        businessProfileId: body.businessProfileId,
        entryDate,
        revenue: body.revenue != null ? new Prisma.Decimal(body.revenue) : undefined,
        leadCount: body.leadCount,
        salesCount: body.salesCount,
        visitorCount: body.visitorCount,
        bookedCallsCount: body.bookedCallsCount,
        adSpend: body.adSpend != null ? new Prisma.Decimal(body.adSpend) : undefined,
        blockerNote: body.blockerNote,
        notes: body.notes,
      },
      update: {
        revenue: body.revenue != null ? new Prisma.Decimal(body.revenue) : undefined,
        leadCount: body.leadCount,
        salesCount: body.salesCount,
        visitorCount: body.visitorCount,
        bookedCallsCount: body.bookedCallsCount,
        adSpend: body.adSpend != null ? new Prisma.Decimal(body.adSpend) : undefined,
        blockerNote: body.blockerNote,
        notes: body.notes,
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

    return this.prisma.dailyTrackingEntry.findMany({
      where: { businessProfileId },
      orderBy: { entryDate: "desc" },
      take: 30,
    });
  }

  async summary(userId: string, businessProfileId: string) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id: businessProfileId },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    const entries = await this.prisma.dailyTrackingEntry.findMany({
      where: { businessProfileId },
      orderBy: { entryDate: "desc" },
      take: 7,
    });

    const totals = entries.reduce(
      (
        acc: {
          revenue: number;
          leadCount: number;
          salesCount: number;
          visitorCount: number;
          bookedCallsCount: number;
          adSpend: number;
        },
        entry: DailyTrackingEntry,
      ) => {
        acc.revenue += Number(entry.revenue ?? 0);
        acc.leadCount += entry.leadCount ?? 0;
        acc.salesCount += entry.salesCount ?? 0;
        acc.visitorCount += entry.visitorCount ?? 0;
        acc.bookedCallsCount += entry.bookedCallsCount ?? 0;
        acc.adSpend += Number(entry.adSpend ?? 0);
        return acc;
      },
      {
        revenue: 0,
        leadCount: 0,
        salesCount: 0,
        visitorCount: 0,
        bookedCallsCount: 0,
        adSpend: 0,
      },
    );

    return {
      businessProfileId,
      last7Days: totals,
      entryCount: entries.length,
      items: entries,
    };
  }
}
