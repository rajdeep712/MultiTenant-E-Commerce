export type QualityType = "GOOD" | "BLUR" | "WRONG_DOC";

export interface ExtractionResult<T = any> {
  isReadable: boolean;

  quality: QualityType;

  qualityReason: string | null;

  data: T | null;
}
