import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { DeleteObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { AppEnvironmentConfig } from "../config/environment";
import type { FileScanner, ScanVerdict } from "./file-storage.provider";

/** Checks image signatures after upload. This is not malware scanning. */
@Injectable()
export class B2ImageValidator implements FileScanner {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly maxBytes: number;

  constructor(config: ConfigService<AppEnvironmentConfig, true>) {
    const endpoint = config.getOrThrow("FILE_B2_ENDPOINT", { infer: true });
    this.bucket = config.getOrThrow("FILE_B2_BUCKET", { infer: true });
    this.maxBytes = config.getOrThrow("FILE_MAX_BYTES", { infer: true });
    this.client = new S3Client({
      region: new URL(endpoint).hostname.split(".")[1], endpoint, forcePathStyle: true,
      credentials: {
        accessKeyId: config.getOrThrow("FILE_B2_KEY_ID", { infer: true }),
        secretAccessKey: config.getOrThrow("FILE_B2_APPLICATION_KEY", { infer: true }),
      },
    });
  }

  async scan(storageKey: string): Promise<ScanVerdict> {
    const object = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: storageKey }));
    if (!object.Body || !object.ContentLength || object.ContentLength > this.maxBytes) {
      throw new Error("B2 image is empty or exceeds the configured size limit");
    }
    const bytes = await object.Body.transformToByteArray();
    if (bytes.length !== object.ContentLength || bytes.length > this.maxBytes) {
      throw new Error("B2 image changed size during download");
    }
    if (isAllowedImage(bytes, object.ContentType)) return "clean";
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: storageKey }));
    return "failed";
  }
}

export function isAllowedImage(bytes: Uint8Array, contentType?: string): boolean {
  const b = Buffer.from(bytes);
  if (contentType === "image/jpeg") return b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (contentType === "image/png") return b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (contentType === "image/webp") return b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP";
  return false;
}
