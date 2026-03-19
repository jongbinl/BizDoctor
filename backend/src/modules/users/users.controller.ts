import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthGuard } from "../auth/auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import { UpdateUserDto } from "./users.dto";
import { UsersService } from "./users.service";

@ApiTags("users")
@UseGuards(AuthGuard)
@Controller("users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me/profile")
  findProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.findProfile(user.userId);
  }

  @Patch("me")
  update(@CurrentUser() user: AuthenticatedUser, @Body() body: UpdateUserDto) {
    return this.usersService.update(user.userId, body);
  }
}
