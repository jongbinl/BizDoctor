import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { UpdateUserDto } from "./users.dto";

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException("User not found.");
    }

    const latestBusinessProfile = await this.prisma.businessProfile.findFirst({
      where: { userId },
      orderBy: { updatedAt: "desc" },
    });

    return {
      user,
      latestBusinessProfile,
    };
  }

  async update(userId: string, body: UpdateUserDto) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existing) {
      throw new NotFoundException("User not found.");
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(body.email ? { email: body.email } : {}),
        ...(body.fullName ? { fullName: body.fullName } : {}),
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
