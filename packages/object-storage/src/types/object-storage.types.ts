export type ObjectStorageConfig = {
  region: string;
  credentials: {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken?: string;
  };
  endpoint?: string;
};

export type ObjectLocation = {
  bucket: string;
  key: string;
};

export type UploadInput = ObjectLocation & {
  mimeType: string;
  sizeBytes: number;
  expiresInSeconds?: number;
};

export type SignedUpload = {
  url: string;
  method: "PUT";
  headers: Record<string, string>;
  expiresAt: string;
};

export type ObjectMetadata = {
  sizeBytes: number;
  mimeType: string | null;
  etag: string | null;
};
