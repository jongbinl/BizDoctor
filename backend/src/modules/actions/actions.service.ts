import {
  ActionSource,
  ActionStatus,
  Prisma,
} from "@prisma/client";
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateActionItemDto, UpdateActionItemDto } from "./actions.dto";

@Injectable()
export class ActionsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string, businessProfileId: string) {
    await this.ensureBusinessOwnership(userId, businessProfileId);

    return this.prisma.actionItem.findMany({
      where: { userId, businessProfileId },
      orderBy: [
        { status: "asc" },
        { priority: "asc" },
        { createdAt: "desc" },
      ],
    });
  }

  async create(userId: string, body: CreateActionItemDto) {
    await this.ensureBusinessOwnership(userId, body.businessProfileId);

    const latestReport = await this.prisma.analysisReport.findFirst({
      where: { businessProfileId: body.businessProfileId },
      orderBy: { createdAt: "desc" },
    });

    if (!latestReport) {
      throw new NotFoundException("Create a diagnosis report before adding action items.");
    }

    return this.prisma.actionItem.create({
      data: {
        userId,
        businessProfileId: body.businessProfileId,
        analysisReportId: latestReport.id,
        title: body.title,
        description: body.description,
        priority: body.priority,
        timelineDays: body.timelineDays,
        status: ActionStatus.pending,
        source: ActionSource.user_created,
      },
    });
  }

  async update(userId: string, id: string, body: UpdateActionItemDto) {
    const item = await this.prisma.actionItem.findUnique({
      where: { id },
      include: { businessProfile: true },
    });

    if (!item || item.businessProfile.userId !== userId) {
      throw new NotFoundException("Action item not found.");
    }

    const data: Prisma.ActionItemUpdateInput = {};

    if (body.title !== undefined) {
      data.title = body.title;
    }

    if (body.description !== undefined) {
      data.description = body.description;
    }

    if (body.priority !== undefined) {
      data.priority = body.priority;
    }

    if (body.status !== undefined) {
      data.status = body.status;
    }

    return this.prisma.actionItem.update({
      where: { id },
      data,
    });
  }

  private async ensureBusinessOwnership(userId: string, businessProfileId: string) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id: businessProfileId },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }
  }
}
