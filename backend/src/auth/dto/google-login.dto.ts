import { IsIn, IsString, MaxLength, MinLength } from "class-validator";

export class GoogleLoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(8192)
  credential!: string;

  @IsIn(["login", "register"])
  intent!: "login" | "register";
}
