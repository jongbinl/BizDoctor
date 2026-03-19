import { Module } from "@nestjs/common";
import { OpenAiModule } from "../openai/openai.module";
import { CheckinsController } from "./checkins.controller";
import { CheckinsService } from "./checkins.service";

@Module({
  imports: [OpenAiModule],
  controllers: [CheckinsController],
  providers: [CheckinsService],
})
export class CheckinsModule {}
