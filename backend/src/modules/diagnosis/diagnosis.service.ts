import { Injectable, NotFoundException } from "@nestjs/common";
import { DiagnosisCategory, DiagnosisSessionStatus, Prisma } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { OpenAiService } from "../openai/openai.service";
import { ReportsService } from "../reports/reports.service";
import {
  CORE_QUESTION_KEYS,
  DIAGNOSIS_QUESTIONS,
  FOLLOW_UP_RULES,
  INDUSTRY_QUESTION_KEYS,
  STAGE_QUESTION_KEYS,
} from "./diagnosis-question-bank";
import {
  CompleteDiagnosisDto,
  CreateDiagnosisSessionDto,
  PreviewDiagnosisPlanDto,
  SubmitDiagnosisAnswerDto,
} from "./diagnosis.dto";
import { toSupportedIndustry, toSupportedStage } from "./diagnosis.helpers";
import { BusinessIndustry, BusinessStage, DiagnosisQuestion } from "./diagnosis.types";

@Injectable()
export class DiagnosisService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reportsService: ReportsService,
    private readonly openAiService: OpenAiService,
  ) {}

  getQuestionBank() {
    return {
      totalQuestions: DIAGNOSIS_QUESTIONS.length,
      coreQuestionKeys: CORE_QUESTION_KEYS,
      followUpRules: FOLLOW_UP_RULES,
      questions: DIAGNOSIS_QUESTIONS,
    };
  }

  previewPlan(input: PreviewDiagnosisPlanDto) {
    const questions = this.buildPlan(input.stage, input.industry, {
      acquisitionChannels: input.acquisitionChannels,
      marginHealth: input.marginHealth,
      repeatPurchaseRate: input.repeatPurchaseRate,
      teamSize: input.teamSize,
    });

    return {
      stage: input.stage,
      industry: input.industry,
      totalQuestions: questions.length,
      questions,
    };
  }

  async createSession(userId: string, body: CreateDiagnosisSessionDto) {
    const businessProfile = await this.prisma.businessProfile.findUnique({
      where: { id: body.businessProfileId },
    });

    if (!businessProfile || businessProfile.userId !== userId) {
      throw new NotFoundException("Business profile not found.");
    }

    const session = await this.prisma.diagnosisSession.create({
      data: {
        userId: businessProfile.userId,
        businessProfileId: businessProfile.id,
        status: DiagnosisSessionStatus.in_progress,
        currentStep: 1,
      },
    });

    const plan = this.buildPlan(
      toSupportedStage(businessProfile.businessStage),
      toSupportedIndustry(businessProfile.industry),
      { teamSize: businessProfile.teamSize },
    );

    return {
      sessionId: session.id,
      status: session.status,
      totalQuestions: plan.length,
      nextQuestion: plan[0] ?? null,
    };
  }

  async findSession(userId: string, id: string) {
    const session = await this.prisma.diagnosisSession.findUnique({
      where: { id },
      include: {
        businessProfile: true,
        diagnosisAnswers: {
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!session || session.userId !== userId) {
      throw new NotFoundException("Diagnosis session not found.");
    }

    const plan = this.buildPlan(
      toSupportedStage(session.businessProfile.businessStage),
      toSupportedIndustry(session.businessProfile.industry),
      this.extractSignals(session.businessProfile.teamSize, session.diagnosisAnswers),
    );

    const answeredKeys = new Set(session.diagnosisAnswers.map((answer) => answer.questionKey));
    const nextQuestion = plan.find((question) => !answeredKeys.has(question.questionKey)) ?? null;

    return {
      id: session.id,
      status: session.status,
      currentStep: session.currentStep,
      totalQuestions: plan.length,
      answeredCount: answeredKeys.size,
      nextQuestion,
      answers: session.diagnosisAnswers,
    };
  }

  async submitAnswer(userId: string, id: string, body: SubmitDiagnosisAnswerDto) {
    const session = await this.prisma.diagnosisSession.findUnique({
      where: { id },
      include: {
        businessProfile: true,
        diagnosisAnswers: true,
      },
    });

    if (!session || session.userId !== userId) {
      throw new NotFoundException("Diagnosis session not found.");
    }

    const question = this.getQuestionByKey(body.questionKey);
    const existing = session.diagnosisAnswers.find(
      (answer) => answer.questionKey === body.questionKey,
    );

    if (existing) {
      await this.prisma.diagnosisAnswer.update({
        where: { id: existing.id },
        data: {
          answerText: body.answerText,
          answerJson: body.answerJson as Prisma.InputJsonValue | undefined,
        },
      });
    } else {
      await this.prisma.diagnosisAnswer.create({
        data: {
          diagnosisSessionId: id,
          questionKey: question.questionKey,
          questionText: question.question,
          answerText: body.answerText,
          answerJson: body.answerJson as Prisma.InputJsonValue | undefined,
          category: question.category as DiagnosisCategory,
        },
      });
    }

    const refreshedAnswers = await this.prisma.diagnosisAnswer.findMany({
      where: { diagnosisSessionId: id },
      orderBy: { createdAt: "asc" },
    });

    const plan = this.buildPlan(
      toSupportedStage(session.businessProfile.businessStage),
      toSupportedIndustry(session.businessProfile.industry),
      this.extractSignals(session.businessProfile.teamSize, refreshedAnswers),
    );

    const answeredKeys = new Set(refreshedAnswers.map((answer) => answer.questionKey));
    const nextQuestion = plan.find((item) => !answeredKeys.has(item.questionKey)) ?? null;
    const currentStep = Math.min(answeredKeys.size + 1, plan.length);

    await this.prisma.diagnosisSession.update({
      where: { id },
      data: {
        currentStep,
      },
    });

    return {
      sessionId: id,
      answeredCount: answeredKeys.size,
      totalQuestions: plan.length,
      nextQuestion,
      isComplete: nextQuestion === null,
    };
  }

  async complete(userId: string, id: string, _body: CompleteDiagnosisDto) {
    const session = await this.prisma.diagnosisSession.findUnique({
      where: { id },
      include: {
        diagnosisAnswers: true,
      },
    });

    if (!session || session.userId !== userId) {
      throw new NotFoundException("Diagnosis session not found.");
    }

    await this.structureEligibleAnswers(session.id, session.diagnosisAnswers);

    const updatedSession = await this.prisma.diagnosisSession.update({
      where: { id },
      data: {
        status: DiagnosisSessionStatus.completed,
        completedAt: new Date(),
      },
    });

    const generated = await this.reportsService.generateForSession(id);

    return {
      session: updatedSession,
      generated,
    };
  }

  private getQuestionByKey(questionKey: string): DiagnosisQuestion {
    const question = DIAGNOSIS_QUESTIONS.find((item) => item.questionKey === questionKey);

    if (!question) {
      throw new NotFoundException(`Question not found: ${questionKey}`);
    }

    return question;
  }

  private async structureEligibleAnswers(
    diagnosisSessionId: string,
    answers: Array<{ id: string; questionKey: string; answerText: string; answerJson: unknown }>,
  ) {
    const eligibleAnswers = answers
      .map((answer) => ({
        answer,
        question: DIAGNOSIS_QUESTIONS.find((item) => item.questionKey === answer.questionKey),
      }))
      .filter(
        (
          item,
        ): item is {
          answer: { id: string; questionKey: string; answerText: string; answerJson: unknown };
          question: DiagnosisQuestion;
        } => {
          if (!item.question) {
            return false;
          }

          const question = item.question;

          return (
            !item.answer.answerJson &&
            item.answer.answerText.trim().length > 0 &&
            ["text", "textarea", "number"].includes(question.answerType)
          );
        },
      );

    if (eligibleAnswers.length === 0) {
      return;
    }

    const structured = await this.openAiService.structureDiagnosisAnswersBatch(
      eligibleAnswers.map(({ answer, question }) => ({
        questionKey: question.questionKey,
        questionLabel: question.label,
        question: question.question,
        answerType: question.answerType,
        answerText: answer.answerText,
        goal: question.goal,
        mappingTarget: question.mappingTarget,
      })),
    );

    if (!structured) {
      return;
    }

    await Promise.all(
      eligibleAnswers.map(({ answer }) => {
        const answerJson = structured[answer.questionKey];
        if (!answerJson) {
          return Promise.resolve();
        }

        return this.prisma.diagnosisAnswer.update({
          where: { id: answer.id },
          data: {
            answerJson: answerJson as Prisma.InputJsonValue,
          },
        });
      }),
    );
  }

  private buildPlan(
    stage: BusinessStage,
    industry: BusinessIndustry,
    signals: {
      acquisitionChannels?: string[];
      marginHealth?: string;
      repeatPurchaseRate?: string;
      teamSize?: number;
    },
  ) {
    const selectedKeys = new Set<string>([
      ...CORE_QUESTION_KEYS,
      ...STAGE_QUESTION_KEYS[stage],
      ...INDUSTRY_QUESTION_KEYS[industry],
    ]);

    for (const rule of FOLLOW_UP_RULES) {
      const sourceAnswer = this.readSourceAnswer(rule.sourceQuestionKey, signals);

      if (this.matchesRule(sourceAnswer, rule.operator, rule.value)) {
        selectedKeys.add(rule.nextQuestionKey);
      }
    }

    return Array.from(selectedKeys).map((key) => this.getQuestionByKey(key));
  }

  private readSourceAnswer(
    questionKey: string,
    input: {
      acquisitionChannels?: string[];
      marginHealth?: string;
      repeatPurchaseRate?: string;
      teamSize?: number;
    },
  ) {
    switch (questionKey) {
      case "acquisition_channels":
        return input.acquisitionChannels ?? [];
      case "margin_health":
        return input.marginHealth;
      case "team_size":
        return input.teamSize;
      case "repeat_purchase_rate":
        return input.repeatPurchaseRate;
      default:
        return undefined;
    }
  }

  private extractSignals(
    teamSize: number,
    answers: Array<{
      questionKey: string;
      answerText: string;
      answerJson: unknown;
    }>,
  ) {
    const acquisitionAnswer = answers.find((answer) => answer.questionKey === "acquisition_channels");
    const marginAnswer = answers.find((answer) => answer.questionKey === "margin_health");
    const repeatAnswer = answers.find((answer) => answer.questionKey === "repeat_purchase_rate");

    return {
      teamSize,
      acquisitionChannels: this.parseStringArray(acquisitionAnswer?.answerJson, acquisitionAnswer?.answerText),
      marginHealth: marginAnswer?.answerText,
      repeatPurchaseRate: repeatAnswer?.answerText,
    };
  }

  private parseStringArray(answerJson: unknown, fallbackText?: string) {
    if (Array.isArray(answerJson)) {
      return answerJson.filter((item): item is string => typeof item === "string");
    }

    if (
      typeof answerJson === "object" &&
      answerJson !== null &&
      "values" in answerJson &&
      Array.isArray((answerJson as { values?: unknown[] }).values)
    ) {
      return (answerJson as { values: unknown[] }).values.filter(
        (item): item is string => typeof item === "string",
      );
    }

    if (fallbackText) {
      return fallbackText
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return [];
  }

  private matchesRule(
    sourceAnswer: string | number | string[] | undefined,
    operator: "includes" | "equals",
    value: string | number,
  ) {
    if (sourceAnswer === undefined) {
      return false;
    }

    if (operator === "includes" && Array.isArray(sourceAnswer)) {
      return sourceAnswer.includes(String(value));
    }

    if (operator === "equals") {
      return sourceAnswer === value;
    }

    return false;
  }
}
