import { S3Storage } from "./providers/s3.storage";
import { ObjectStorageProvider } from "./types/object-storage.enum";
import type { IObjectStorage } from "./types/object-storage.interface";
import type { ObjectStorageConfig } from "./types/object-storage.types";

export class ObjectStorageFactory {
  static create(
    provider: ObjectStorageProvider,
    config: ObjectStorageConfig,
  ): IObjectStorage {
    switch (provider) {
      case ObjectStorageProvider.S3:
        return new S3Storage(config);
      default:
        throw new Error(`Unsupported object storage provider: ${provider}`);
    }
  }
}
