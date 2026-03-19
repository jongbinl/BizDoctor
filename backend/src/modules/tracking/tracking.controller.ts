import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthGuard } from "../auth/auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import { UpsertDailyTrackingEntryDto } from "./tracking.dto";
import { TrackingService } from "./tracking.service";

@ApiTags("daily-tracking")
@UseGuards(AuthGuard)
@Controller()
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Post("daily-tracking")
  upsert(@CurrentUser() user: AuthenticatedUser, @Body() body: UpsertDailyTrackingEntryDto) {
    return this.trackingService.upsert(user.userId, body);
  }

  @Get("business-profiles/:id/daily-tracking")
  list(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.trackingService.list(user.userId, id);
  }

  @Get("business-profiles/:id/daily-tracking/summary")
  summary(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.trackingService.summary(user.userId, id);
  }
}
