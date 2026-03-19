import { Module } from "@nestjs/common";
import { OpenAiModule } from "../openai/openai.module";
import { ReportsModule } from "../reports/reports.module";
import { DiagnosisController } from "./diagnosis.controller";
import { DiagnosisService } from "./diagnosis.service";

@Module({
  imports: [ReportsModule, OpenAiModule],
  controllers: [DiagnosisController],
  providers: [DiagnosisService],
})
export class DiagnosisModule {}
