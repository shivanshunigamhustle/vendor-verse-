import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { AuthModule } from "../auth/auth.module";
import { AppEnvironmentConfig } from "../config/environment";
import { FileScanHandler } from "./file-scan.handler";
import {
  FILE_SCANNER,
  FILE_STORAGE_PROVIDER,
  BackblazeB2FileStorageProvider,
  LocalTestFileScanner,
  LocalTestFileStorageProvider,
} from "./file-storage.provider";
import { B2ImageValidator } from "./b2-image-validator";
import { FilesController } from "./files.controller";
import { FilesService } from "./files.service";

/**
 * Storage is selected by FILE_STORAGE_PROVIDER. B2 images are signature
 * checked after upload; no malware scanner is configured.
 */
type Config = ConfigService<AppEnvironmentConfig, true>;
const useLocalTest = (config: Config) =>
  config.get("FILE_STORAGE_PROVIDER", { infer: true }) === "local-test";
const useB2 = (config: Config) =>
  config.get("FILE_STORAGE_PROVIDER", { infer: true }) === "backblaze-b2";

@Module({
  imports: [AuthModule],
  controllers: [FilesController],
  providers: [
    FilesService,
    FileScanHandler,
    {
      provide: FILE_STORAGE_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: Config) =>
        useLocalTest(config)
          ? new LocalTestFileStorageProvider(config)
          : useB2(config)
            ? new BackblazeB2FileStorageProvider(config)
            : null,
    },
    {
      provide: FILE_SCANNER,
      inject: [ConfigService],
      useFactory: (config: Config) =>
        useLocalTest(config)
          ? new LocalTestFileScanner(config)
          : useB2(config)
            ? new B2ImageValidator(config)
            : null,
    },
  ],
  exports: [FilesService],
})
export class FilesModule {}
