import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AppEnvironmentConfig } from "../config/environment";

export interface OtpDeliveryProvider {
  issue(): Promise<string>;
}

@Injectable()
export class LocalTestOtpDeliveryProvider implements OtpDeliveryProvider {
  constructor(private readonly config: ConfigService<AppEnvironmentConfig, true>) {
    if (
      config.get("OTP_PROVIDER", { infer: true }) !== "disabled" &&
      config.get("APP_ENV", { infer: true }) !== "local" &&
      config.get("APP_ENV", { infer: true }) !== "test" &&
      !(config.get("APP_ENV", { infer: true }) === "development" &&
        config.get("ALLOW_INSECURE_DEV_OTP", { infer: true }))
    ) {
      throw new Error("The fixed OTP provider is restricted to local/test or explicitly enabled development");
    }
  }

  async issue(): Promise<string> {
    if (this.config.get("OTP_PROVIDER", { infer: true }) === "disabled") {
      throw new Error("OTP delivery is disabled");
    }
    return "123456";
  }
}
