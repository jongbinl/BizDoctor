import { Injectable, NotFoundException } from "@nestjs/common";
import { BusinessStage, PrimaryGoal } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateBusinessProfileDto, UpdateBusinessProfileDto } from "./businesses.dto";

@Injectable()
export class BusinessesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, body: CreateBusinessProfileDto) {
    const business = await this.prisma.businessProfile.create({
      data: {
        userId,
        businessName: body.businessName,
        industry: body.industry,
        businessStage: body.businessStage as BusinessStage,
        monthlyRevenueRange: body.monthlyRevenueRange,
        teamSize: body.teamSize,
        primaryGoal: body.primaryGoal as PrimaryGoal,
      },
    });

    return business;
  }

  async findOne(userId: string, id: string) {
    const business = await this.prisma.businessProfile.findUnique({
      where: { id },
    });

    if (!business || business.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    return business;
  }

  async update(userId: string, id: string, body: UpdateBusinessProfileDto) {
    const existing = await this.prisma.businessProfile.findUnique({
      where: { id },
    });

    if (!existing || existing.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    return this.prisma.businessProfile.update({
      where: { id },
      data: {
        ...(body.businessName ? { businessName: body.businessName } : {}),
        ...(body.industry ? { industry: body.industry } : {}),
        ...(body.businessStage
          ? { businessStage: body.businessStage as BusinessStage }
          : {}),
        ...(body.monthlyRevenueRange
          ? { monthlyRevenueRange: body.monthlyRevenueRange }
          : {}),
        ...(typeof body.teamSize === "number" ? { teamSize: body.teamSize } : {}),
        ...(body.primaryGoal
          ? { primaryGoal: body.primaryGoal as PrimaryGoal }
          : {}),
      },
    });
  }
}
