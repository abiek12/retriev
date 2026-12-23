import type {
  ObjectLocation,
  ObjectMetadata,
  SignedUpload,
  UploadInput,
} from "./object-storage.types";

export interface IObjectStorage {
  createUploadUrl(input: UploadInput): Promise<SignedUpload>;
  getMetadata(location: ObjectLocation): Promise<ObjectMetadata | null>;
  getObject(location: ObjectLocation): Promise<Uint8Array>;
}
