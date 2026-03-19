-- CreateEnum
CREATE TYPE "BusinessStage" AS ENUM ('idea', 'early_operation', 'growth_stage');

-- CreateEnum
CREATE TYPE "PrimaryGoal" AS ENUM ('increase_revenue', 'acquire_customers', 'improve_operations', 'strengthen_brand', 'reduce_costs');

-- CreateEnum
CREATE TYPE "DiagnosisSessionStatus" AS ENUM ('in_progress', 'completed', 'abandoned');

-- CreateEnum
CREATE TYPE "DiagnosisCategory" AS ENUM ('market', 'offer', 'revenue', 'marketing', 'operations', 'brand', 'growth');

-- CreateEnum
CREATE TYPE "ActionPriority" AS ENUM ('high', 'medium', 'low');

-- CreateEnum
CREATE TYPE "ActionStatus" AS ENUM ('pending', 'in_progress', 'completed');

-- CreateEnum
CREATE TYPE "ActionSource" AS ENUM ('ai_generated', 'user_created');

-- CreateEnum
CREATE TYPE "WeeklyStatus" AS ENUM ('on_track', 'at_risk', 'off_track');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "business_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "business_name" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "business_stage" "BusinessStage" NOT NULL,
    "monthly_revenue_range" TEXT NOT NULL,
    "team_size" INTEGER NOT NULL,
    "primary_goal" "PrimaryGoal" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "business_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnosis_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "status" "DiagnosisSessionStatus" NOT NULL,
    "current_step" INTEGER NOT NULL DEFAULT 1,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnosis_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnosis_answers" (
    "id" TEXT NOT NULL,
    "diagnosis_session_id" TEXT NOT NULL,
    "question_key" TEXT NOT NULL,
    "question_text" TEXT NOT NULL,
    "answer_text" TEXT NOT NULL,
    "answer_json" JSONB,
    "category" "DiagnosisCategory" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "diagnosis_answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnosis_snapshots" (
    "id" TEXT NOT NULL,
    "diagnosis_session_id" TEXT NOT NULL,
    "normalized_profile" JSONB NOT NULL,
    "scoring_input" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "diagnosis_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analysis_reports" (
    "id" TEXT NOT NULL,
    "diagnosis_session_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "snapshot_summary" TEXT NOT NULL,
    "strengths" JSONB NOT NULL,
    "critical_issues" JSONB NOT NULL,
    "seven_day_plan" JSONB NOT NULL,
    "thirty_day_plan" JSONB NOT NULL,
    "kpi_recommendations" JSONB NOT NULL,
    "scorecard" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analysis_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "action_items" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "analysis_report_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "priority" "ActionPriority" NOT NULL,
    "timeline_days" INTEGER NOT NULL,
    "status" "ActionStatus" NOT NULL,
    "source" "ActionSource" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "action_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "weekly_checkins" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "business_profile_id" TEXT NOT NULL,
    "week_start_date" DATE NOT NULL,
    "wins" TEXT,
    "blockers" TEXT,
    "metrics_json" JSONB,
    "overall_status" "WeeklyStatus" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "weekly_checkins_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "diagnosis_snapshots_diagnosis_session_id_key" ON "diagnosis_snapshots"("diagnosis_session_id");

-- AddForeignKey
ALTER TABLE "business_profiles" ADD CONSTRAINT "business_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnosis_sessions" ADD CONSTRAINT "diagnosis_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnosis_sessions" ADD CONSTRAINT "diagnosis_sessions_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnosis_answers" ADD CONSTRAINT "diagnosis_answers_diagnosis_session_id_fkey" FOREIGN KEY ("diagnosis_session_id") REFERENCES "diagnosis_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnosis_snapshots" ADD CONSTRAINT "diagnosis_snapshots_diagnosis_session_id_fkey" FOREIGN KEY ("diagnosis_session_id") REFERENCES "diagnosis_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_reports" ADD CONSTRAINT "analysis_reports_diagnosis_session_id_fkey" FOREIGN KEY ("diagnosis_session_id") REFERENCES "diagnosis_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analysis_reports" ADD CONSTRAINT "analysis_reports_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "action_items" ADD CONSTRAINT "action_items_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "action_items" ADD CONSTRAINT "action_items_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "action_items" ADD CONSTRAINT "action_items_analysis_report_id_fkey" FOREIGN KEY ("analysis_report_id") REFERENCES "analysis_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_checkins" ADD CONSTRAINT "weekly_checkins_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "weekly_checkins" ADD CONSTRAINT "weekly_checkins_business_profile_id_fkey" FOREIGN KEY ("business_profile_id") REFERENCES "business_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
