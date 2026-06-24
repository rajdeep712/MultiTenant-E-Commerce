export type DocumentType =
  | "pan"
  | "gst"
  | "bankProof"
  | "tradeLicense"
  | "tradeCertificate"
  | "COI";

export interface DocumentRequirement {
  type: DocumentType;
  label: string;
  required: boolean;
}
