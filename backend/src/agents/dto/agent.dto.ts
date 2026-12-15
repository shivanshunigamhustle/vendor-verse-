import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsDateString, IsIn, IsObject, IsOptional, IsString, IsUUID, Length } from "class-validator";

export class CreateAgentTaskDto {
  @ApiProperty() @IsUUID() leadId!: string;
  @ApiProperty() @IsString() @Length(1, 500) title!: string;
}

export class UpdateAgentTaskDto {
  @ApiProperty() @IsBoolean() completed!: boolean;
}

export class CreateLeadDto {
  @ApiProperty() @IsString() @Length(1, 200)
  prospectName!: string;

  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 200)
  businessName?: string;

  @ApiPropertyOptional({ type: Object }) @IsOptional() @IsObject()
  contactDetails?: Record<string, unknown>;
}

export class UpdateLeadDto {
  @ApiProperty({ description: "Owner-configured pipeline stage." }) @IsString() @Length(1, 100)
  status!: string;
}

export class AddLeadActivityDto {
  @ApiProperty({ enum: ["call", "message", "visit", "note"] }) @IsIn(["call", "message", "visit", "note"])
  activityType!: "call" | "message" | "visit" | "note";

  @ApiPropertyOptional() @IsOptional() @IsString() @Length(1, 2000)
  notes?: string;

  @ApiPropertyOptional() @IsOptional() @IsDateString()
  followUpAt?: string;
}
