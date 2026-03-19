import { Body, Controller, Get, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthGuard } from "../auth/auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import { CreateBusinessProfileDto, UpdateBusinessProfileDto } from "./businesses.dto";
import { BusinessesService } from "./businesses.service";

@ApiTags("business-profiles")
@UseGuards(AuthGuard)
@Controller("business-profiles")
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateBusinessProfileDto) {
    return this.businessesService.create(user.userId, body);
  }

  @Get(":id")
  findOne(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.businessesService.findOne(user.userId, id);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() body: UpdateBusinessProfileDto,
  ) {
    return this.businessesService.update(user.userId, id, body);
  }
}
