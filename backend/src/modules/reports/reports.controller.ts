import { Controller, Get, Param, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthGuard } from "../auth/auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import { ReportsService } from "./reports.service";

@ApiTags("reports")
@UseGuards(AuthGuard)
@Controller()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get("reports/:id")
  findOne(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.reportsService.findOne(user.userId, id);
  }

  @Get("business-profiles/:id/latest-report")
  latest(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.reportsService.latestForBusiness(user.userId, id);
  }
}
