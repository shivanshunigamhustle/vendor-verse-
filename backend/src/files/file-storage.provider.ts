import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { AppEnvironmentConfig } from "../config/environment";

export interface SignedUpload {
  url: string;
  method: "PUT";
  headers: Record<string, string>;
}

/**
 * Private S3-compatible object storage (docs/06). Bytes go directly between
 * clients and the provider using short-lived signed URLs.
 */
export interface FileStorageProvider {
  /** Short-lived URL the client uploads the bytes to. */
  createUploadUrl(input: {
    storageKey: string;
    contentType: string;
    sizeBytes: number;
    expiresInSeconds: number;
  }): Promise<SignedUpload>;
  /** Short-lived URL the authorised caller downloads from. */
  createDownloadUrl(input: {
    storageKey: string;
    expiresInSeconds: number;
  }): Promise<string>;
  /** Size of the stored object, or null when nothing was uploaded. */
  statObject(storageKey: string): Promise<{ sizeBytes: number } | null>;
}

export const FILE_STORAGE_PROVIDER = Symbol("FILE_STORAGE_PROVIDER");

/** Backblaze B2's S3-compatible private bucket adapter. */
@Injectable()
export class BackblazeB2FileStorageProvider implements FileStorageProvider {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(config: ConfigService<AppEnvironmentConfig, true>) {
    const endpoint = config.get("FILE_B2_ENDPOINT", { infer: true });
    const bucket = config.get("FILE_B2_BUCKET", { infer: true });
    const keyId = config.get("FILE_B2_KEY_ID", { infer: true });
    const applicationKey = config.get("FILE_B2_APPLICATION_KEY", { infer: true });
    if (!endpoint || !bucket || !keyId || !applicationKey) {
      throw new Error("Backblaze B2 file storage configuration is incomplete");
    }
    this.bucket = bucket;
    const region = new URL(endpoint).hostname.split(".")[1];
    this.client = new S3Client({
      region,
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId: keyId, secretAccessKey: applicationKey },
    });
  }

  async createUploadUrl(input: {
    storageKey: string;
    contentType: string;
    sizeBytes: number;
    expiresInSeconds: number;
  }): Promise<SignedUpload> {
    const url = await getSignedUrl(
      this.client,
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: input.storageKey,
        ContentType: input.contentType,
      }),
      { expiresIn: input.expiresInSeconds },
    );
    return {
      url,
      method: "PUT",
      headers: { "content-type": input.contentType },
    };
  }

  async createDownloadUrl(input: {
    storageKey: string;
    expiresInSeconds: number;
  }): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: input.storageKey }),
      { expiresIn: input.expiresInSeconds },
    );
  }

  async statObject(storageKey: string): Promise<{ sizeBytes: number } | null> {
    try {
      const result = await this.client.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: storageKey }),
      );
      return typeof result.ContentLength === "number"
        ? { sizeBytes: result.ContentLength }
        : null;
    } catch (error) {
      const candidate = error as { name?: string; $metadata?: { httpStatusCode?: number } };
      if (candidate.name === "NotFound" || candidate.$metadata?.httpStatusCode === 404) {
        return null;
      }
      throw error;
    }
  }
}

export type ScanVerdict = "clean" | "infected" | "failed";

/** Malware scan of an uploaded object (PRS section 16). */
export interface FileScanner {
  scan(storageKey: string): Promise<ScanVerdict>;
}

export const FILE_SCANNER = Symbol("FILE_SCANNER");

function requireLocal(config: ConfigService<AppEnvironmentConfig, true>) {
  const env = config.get("APP_ENV", { infer: true });
  if (env !== "local" && env !== "test") {
    throw new Error(
      "The local-test file adapters are restricted to local/test",
    );
  }
}

/**
 * Local/test stand-in: stores no bytes and every object "exists" at the size
 * the caller declared. It exists so the flow can run end to end before a
 * storage provider is chosen; it must not be used for real files.
 */
@Injectable()
export class LocalTestFileStorageProvider implements FileStorageProvider {
  private readonly declared = new Map<string, number>();

  constructor(config: ConfigService<AppEnvironmentConfig, true>) {
    requireLocal(config);
  }

  async createUploadUrl(input: {
    storageKey: string;
    contentType: string;
    sizeBytes: number;
    expiresInSeconds: number;
  }): Promise<SignedUpload> {
    this.declared.set(input.storageKey, input.sizeBytes);
    return {
      url: `local-test://upload/${input.storageKey}?expires=${input.expiresInSeconds}`,
      method: "PUT",
      headers: { "content-type": input.contentType },
    };
  }

  async createDownloadUrl(input: {
    storageKey: string;
    expiresInSeconds: number;
  }): Promise<string> {
    return `local-test://download/${input.storageKey}?expires=${input.expiresInSeconds}`;
  }

  async statObject(storageKey: string): Promise<{ sizeBytes: number } | null> {
    const sizeBytes = this.declared.get(storageKey);
    return sizeBytes === undefined ? null : { sizeBytes };
  }
}

/** Local/test scanner: reports every object clean. Not a malware scan. */
@Injectable()
export class LocalTestFileScanner implements FileScanner {
  constructor(config: ConfigService<AppEnvironmentConfig, true>) {
    requireLocal(config);
  }

  async scan(): Promise<ScanVerdict> {
    return "clean";
  }
}
