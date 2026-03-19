import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthGuard } from "../auth/auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import { CreateActionItemDto, UpdateActionItemDto } from "./actions.dto";
import { ActionsService } from "./actions.service";

@ApiTags("action-items")
@UseGuards(AuthGuard)
@Controller()
export class ActionsController {
  constructor(private readonly actionsService: ActionsService) {}

  @Get("business-profiles/:id/action-items")
  list(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.actionsService.list(user.userId, id);
  }

  @Post("action-items")
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateActionItemDto) {
    return this.actionsService.create(user.userId, body);
  }

  @Patch("action-items/:id")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() body: UpdateActionItemDto,
  ) {
    return this.actionsService.update(user.userId, id, body);
  }
}
