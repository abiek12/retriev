import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { FetchHttpHandler } from "@smithy/fetch-http-handler";
import type { IObjectStorage } from "../types/object-storage.interface";
import type {
  ObjectLocation,
  ObjectMetadata,
  ObjectStorageConfig,
  SignedUpload,
  UploadInput,
} from "../types/object-storage.types";

export class S3Storage implements IObjectStorage {
  private readonly client: S3Client;

  constructor(config: ObjectStorageConfig) {
    this.client = new S3Client({
      region: config.region,
      credentials: config.credentials,
      endpoint: config.endpoint,
      // Both Bun and Cloudflare Workers provide fetch.
      requestHandler: new FetchHttpHandler(),
      // The browser supplies the file after the upload URL has been signed.
      requestChecksumCalculation: "WHEN_REQUIRED",
    });
  }

  async createUploadUrl(input: UploadInput): Promise<SignedUpload> {
    const expiresInSeconds = input.expiresInSeconds ?? 900;
    if (
      !Number.isInteger(expiresInSeconds) ||
      expiresInSeconds < 1 ||
      expiresInSeconds > 604800
    ) {
      throw new Error("Upload URL expiry must be between 1 and 604800 seconds");
    }
    if (!Number.isSafeInteger(input.sizeBytes) || input.sizeBytes < 0) {
      throw new Error("Object size must be a non-negative integer");
    }

    const signingDate = new Date();
    const command = new PutObjectCommand({
      Bucket: input.bucket,
      Key: input.key,
      ContentType: input.mimeType,
      ContentLength: input.sizeBytes,
    });
    const url = await getSignedUrl(this.client, command, {
      expiresIn: expiresInSeconds,
      signingDate,
      signableHeaders: new Set(["content-type"]),
    });

    return {
      url,
      method: "PUT",
      headers: { "Content-Type": input.mimeType },
      expiresAt: new Date(
        signingDate.getTime() + expiresInSeconds * 1000,
      ).toISOString(),
    };
  }

  async getMetadata(location: ObjectLocation): Promise<ObjectMetadata | null> {
    try {
      const response = await this.client.send(
        new HeadObjectCommand({ Bucket: location.bucket, Key: location.key }),
      );
      if (response.ContentLength === undefined) {
        throw new Error("Object metadata is missing its size");
      }

      return {
        sizeBytes: response.ContentLength,
        mimeType: response.ContentType ?? null,
        etag: response.ETag ?? null,
      };
    } catch (error) {
      if (
        error instanceof S3ServiceException &&
        error.$metadata.httpStatusCode === 404
      ) {
        return null;
      }
      throw error;
    }
  }

  async getObject(location: ObjectLocation): Promise<Uint8Array> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: location.bucket, Key: location.key }),
    );
    if (!response.Body) {
      throw new Error("Object response contains no file data");
    }
    return response.Body.transformToByteArray();
  }
}
