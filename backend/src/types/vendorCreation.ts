export type VendorCreationJobMode = "create" | "poll";

export interface VendorCreationJob {
  applicationId: string;
  mode: VendorCreationJobMode;
  attempt: number;
  idempotencyKey?: string;
}
