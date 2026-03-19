import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthGuard } from "../auth/auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import {
  CreateWeeklyCheckinDto,
  GenerateWeeklyProgressReviewDto,
} from "./checkins.dto";
import { CheckinsService } from "./checkins.service";

@ApiTags("weekly-checkins")
@UseGuards(AuthGuard)
@Controller()
export class CheckinsController {
  constructor(private readonly checkinsService: CheckinsService) {}

  @Post("weekly-checkins")
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateWeeklyCheckinDto) {
    return this.checkinsService.create(user.userId, body);
  }

  @Get("business-profiles/:id/weekly-checkins")
  list(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.checkinsService.list(user.userId, id);
  }

  @Post("weekly-progress-reviews/generate")
  generateReview(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: GenerateWeeklyProgressReviewDto,
  ) {
    return this.checkinsService.generateReview(user.userId, body);
  }
}
