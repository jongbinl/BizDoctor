import { ActionPriority, ActionStatus } from "@prisma/client";
import { IsEnum, IsInt, IsOptional, IsString, Min } from "class-validator";

export class CreateActionItemDto {
  @IsString()
  businessProfileId!: string;

  @IsString()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(ActionPriority)
  priority!: ActionPriority;

  @IsInt()
  @Min(1)
  timelineDays!: number;
}

export class UpdateActionItemDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(ActionPriority)
  priority?: ActionPriority;

  @IsOptional()
  @IsEnum(ActionStatus)
  status?: ActionStatus;
}
