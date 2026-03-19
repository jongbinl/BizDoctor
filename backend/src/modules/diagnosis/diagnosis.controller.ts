import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../auth/current-user.decorator";
import { AuthGuard } from "../auth/auth.guard";
import { AuthenticatedUser } from "../auth/auth.types";
import {
  CompleteDiagnosisDto,
  CreateDiagnosisSessionDto,
  PreviewDiagnosisPlanDto,
  SubmitDiagnosisAnswerDto,
} from "./diagnosis.dto";
import { DiagnosisService } from "./diagnosis.service";

@ApiTags("diagnosis-sessions")
@UseGuards(AuthGuard)
@Controller("diagnosis-sessions")
export class DiagnosisController {
  constructor(private readonly diagnosisService: DiagnosisService) {}

  @Get("question-bank")
  questionBank() {
    return this.diagnosisService.getQuestionBank();
  }

  @Post("plan-preview")
  planPreview(@Body() body: PreviewDiagnosisPlanDto) {
    return this.diagnosisService.previewPlan(body);
  }

  @Post()
  create(@CurrentUser() user: AuthenticatedUser, @Body() body: CreateDiagnosisSessionDto) {
    return this.diagnosisService.createSession(user.userId, body);
  }

  @Get(":id")
  findOne(@CurrentUser() user: AuthenticatedUser, @Param("id") id: string) {
    return this.diagnosisService.findSession(user.userId, id);
  }

  @Post(":id/answers")
  submitAnswer(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() body: SubmitDiagnosisAnswerDto,
  ) {
    return this.diagnosisService.submitAnswer(user.userId, id, body);
  }

  @Post(":id/complete")
  complete(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Body() body: CompleteDiagnosisDto,
  ) {
    return this.diagnosisService.complete(user.userId, id, body);
  }
}
