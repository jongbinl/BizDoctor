import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

type JsonRecord = Record<string, unknown>;

type StructureDiagnosisAnswerInput = {
  questionKey: string;
  questionLabel: string;
  question: string;
  answerType: string;
  answerText: string;
  goal: string;
  mappingTarget: string;
};

type StructuredDiagnosisAnswer = {
  normalizedValue: string;
  summary: string;
  tags: string[];
  mappedFields: JsonRecord;
  confidence: "low" | "medium" | "high";
};

type StructuredDiagnosisAnswerBatchItem = StructuredDiagnosisAnswer & {
  questionKey: string;
};

type GeneratedReportPayload = {
  summary: string;
  strengths: string[];
  criticalIssues: string[];
  sevenDayPlan: Array<{
    title: string;
    description: string;
    priority: "high" | "medium";
  }>;
  thirtyDayPlan: Array<{
    title: string;
    description: string;
  }>;
  kpiRecommendations: Array<{
    name: string;
    reason: string;
  }>;
};

type GeneratedWeeklyProgressReview = {
  summary: string;
  bottleneckShift: string;
  nextWeekPriorities: string[];
};

@Injectable()
export class OpenAiService {
  private readonly logger = new Logger(OpenAiService.name);

  constructor(private readonly configService: ConfigService) {}

  isConfigured() {
    return Boolean(this.configService.get<string>("OPENAI_API_KEY"));
  }

  async structureDiagnosisAnswer(
    input: StructureDiagnosisAnswerInput,
  ): Promise<StructuredDiagnosisAnswer | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const system = [
      "You normalize business diagnosis answers into compact JSON.",
      "Return only valid JSON.",
      "Do not include markdown fences.",
      "Keep tags short and practical.",
      "mappedFields should align to the provided mapping target when possible.",
    ].join(" ");

    const user = JSON.stringify(
      {
        task: "Normalize a business diagnosis answer.",
        question: {
          key: input.questionKey,
          label: input.questionLabel,
          prompt: input.question,
          answerType: input.answerType,
          goal: input.goal,
          mappingTarget: input.mappingTarget,
        },
        answerText: input.answerText,
        outputSchema: {
          normalizedValue: "short normalized string",
          summary: "1 short sentence",
          tags: ["short_tag"],
          mappedFields: {
            [input.mappingTarget]: "best effort mapped value",
          },
          confidence: "low | medium | high",
        },
      },
      null,
      2,
    );

    return this.callJsonResponse<StructuredDiagnosisAnswer>({
      model: this.configService.get<string>("OPENAI_STRUCTURING_MODEL") ?? "gpt-5-nano",
      system,
      user,
    });
  }

  async structureDiagnosisAnswersBatch(
    inputs: StructureDiagnosisAnswerInput[],
  ): Promise<Record<string, StructuredDiagnosisAnswer> | null> {
    if (!this.isConfigured() || inputs.length === 0) {
      return null;
    }

    const system = [
      "You normalize business diagnosis answers into compact JSON.",
      "Return only valid JSON.",
      "Do not include markdown fences.",
      "For every input item, return one result keyed by questionKey.",
      "Keep tags short and practical.",
      "mappedFields should align to the provided mapping target when possible.",
    ].join(" ");

    const user = JSON.stringify(
      {
        task: "Normalize a batch of business diagnosis answers.",
        items: inputs.map((input) => ({
          questionKey: input.questionKey,
          questionLabel: input.questionLabel,
          prompt: input.question,
          answerType: input.answerType,
          goal: input.goal,
          mappingTarget: input.mappingTarget,
          answerText: input.answerText,
        })),
        outputSchema: {
          items: [
            {
              questionKey: "string",
              normalizedValue: "short normalized string",
              summary: "1 short sentence",
              tags: ["short_tag"],
              mappedFields: {
                target_field: "best effort mapped value",
              },
              confidence: "low | medium | high",
            },
          ],
        },
      },
      null,
      2,
    );

    const response = await this.callJsonResponse<{
      items: StructuredDiagnosisAnswerBatchItem[];
    }>({
      model: this.configService.get<string>("OPENAI_STRUCTURING_MODEL") ?? "gpt-5-nano",
      system,
      user,
    });

    if (!response?.items || !Array.isArray(response.items)) {
      return null;
    }

    return Object.fromEntries(
      response.items
        .filter((item) => typeof item.questionKey === "string" && item.questionKey.trim())
        .map((item) => [
          item.questionKey,
          {
            normalizedValue: item.normalizedValue,
            summary: item.summary,
            tags: Array.isArray(item.tags) ? item.tags : [],
            mappedFields: item.mappedFields ?? {},
            confidence: item.confidence,
          },
        ]),
    );
  }

  async generateDiagnosisReport(input: {
    normalizedProfile: JsonRecord;
    scorecard: JsonRecord;
    draft: GeneratedReportPayload;
  }): Promise<GeneratedReportPayload | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const system = [
      "You write concise, practical business consulting reports for small business owners.",
      "Return only valid JSON.",
      "Do not use markdown fences.",
      "Keep the tone direct, practical, specific, and commercially sharp.",
      "Do not invent metrics that are not supported by the provided context.",
      "Preserve the existing JSON shape.",
      "sevenDayPlan must contain exactly 3 items with priority high or medium.",
      "criticalIssues must contain exactly 3 items when enough evidence exists.",
      "Avoid generic advice and avoid empty motivational language.",
      "Write like an experienced small-business growth consultant.",
    ].join(" ");

    const user = JSON.stringify(
      {
        task: "Rewrite a diagnosis report draft into stronger consulting language.",
        normalizedProfile: input.normalizedProfile,
        scorecard: input.scorecard,
        draft: input.draft,
        outputSchema: {
          summary: "string",
          strengths: ["string"],
          criticalIssues: ["string"],
          sevenDayPlan: [
            {
              title: "string",
              description: "string",
              priority: "high",
            },
          ],
          thirtyDayPlan: [
            {
              title: "string",
              description: "string",
            },
          ],
          kpiRecommendations: [
            {
              name: "string",
              reason: "string",
            },
          ],
        },
      },
      null,
      2,
    );

    return this.callJsonResponse<GeneratedReportPayload>({
      model: this.configService.get<string>("OPENAI_REPORT_MODEL") ?? "gpt-5-mini",
      system,
      user,
    });
  }

  async generateWeeklyProgressReview(input: {
    businessProfile: JsonRecord;
    latestReport: JsonRecord | null;
    weeklyCheckin: JsonRecord;
    actionItems: JsonRecord[];
    fallback: {
      summary: string;
      bottleneckShift: string;
      nextWeekPriorities: string[];
      actionSummary: JsonRecord;
    };
  }): Promise<GeneratedWeeklyProgressReview | null> {
    if (!this.isConfigured()) {
      return null;
    }

    const system = [
      "You write concise weekly business progress reviews for small business operators.",
      "Return only valid JSON.",
      "Do not use markdown fences.",
      "Be practical, specific, and action-oriented.",
      "Use the weekly check-in and action status as the main basis for the review.",
      "Do not invent improvements that are not supported by the inputs.",
      "nextWeekPriorities must contain exactly 3 short action lines.",
    ].join(" ");

    const user = JSON.stringify(
      {
        task: "Generate a weekly business progress review.",
        businessProfile: input.businessProfile,
        latestReport: input.latestReport,
        weeklyCheckin: input.weeklyCheckin,
        actionItems: input.actionItems,
        fallback: input.fallback,
        outputSchema: {
          summary: "string",
          bottleneckShift: "string",
          nextWeekPriorities: ["string"],
        },
      },
      null,
      2,
    );

    return this.callJsonResponse<GeneratedWeeklyProgressReview>({
      model: this.configService.get<string>("OPENAI_REPORT_MODEL") ?? "gpt-5-mini",
      system,
      user,
    });
  }

  private async callJsonResponse<T extends JsonRecord | JsonRecord[] | GeneratedReportPayload>({
    model,
    system,
    user,
  }: {
    model: string;
    system: string;
    user: string;
  }): Promise<T | null> {
    const apiKey = this.configService.get<string>("OPENAI_API_KEY");
    const baseUrl =
      this.configService.get<string>("OPENAI_BASE_URL") ?? "https://api.openai.com/v1";

    if (!apiKey) {
      return null;
    }

    try {
      const response = await fetch(`${baseUrl}/responses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          input: [
            {
              role: "system",
              content: [{ type: "input_text", text: system }],
            },
            {
              role: "user",
              content: [{ type: "input_text", text: user }],
            },
          ],
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.warn(`OpenAI request failed (${response.status}): ${errorText}`);
        return null;
      }

      const payload = (await response.json()) as JsonRecord;
      const text = this.extractText(payload);

      if (!text) {
        this.logger.warn("OpenAI response did not include output text.");
        return null;
      }

      return JSON.parse(text) as T;
    } catch (error) {
      this.logger.warn(
        `OpenAI request failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
      return null;
    }
  }

  private extractText(payload: JsonRecord) {
    if (typeof payload.output_text === "string" && payload.output_text.trim()) {
      return payload.output_text.trim();
    }

    if (!Array.isArray(payload.output)) {
      return null;
    }

    for (const item of payload.output) {
      if (
        typeof item === "object" &&
        item !== null &&
        Array.isArray((item as { content?: unknown[] }).content)
      ) {
        for (const contentItem of (item as { content: unknown[] }).content) {
          if (
            typeof contentItem === "object" &&
            contentItem !== null &&
            "text" in contentItem &&
            typeof (contentItem as { text?: unknown }).text === "string"
          ) {
            return ((contentItem as { text: string }).text).trim();
          }
        }
      }
    }

    return null;
  }
}
