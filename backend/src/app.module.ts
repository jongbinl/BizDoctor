import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AppController } from "./app.controller";
import { ActionsModule } from "./modules/actions/actions.module";
import { AuthModule } from "./modules/auth/auth.module";
import { BusinessesModule } from "./modules/businesses/businesses.module";
import { CheckinsModule } from "./modules/checkins/checkins.module";
import { DiagnosisModule } from "./modules/diagnosis/diagnosis.module";
import { OpenAiModule } from "./modules/openai/openai.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ReportsModule } from "./modules/reports/reports.module";
import { TrackingModule } from "./modules/tracking/tracking.module";
import { UsersModule } from "./modules/users/users.module";

@Module({
  controllers: [AppController],
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    OpenAiModule,
    AuthModule,
    UsersModule,
    BusinessesModule,
    TrackingModule,
    DiagnosisModule,
    ReportsModule,
    ActionsModule,
    CheckinsModule,
  ],
})
export class AppModule {}
