/**
 * Document Verification Utilities
 * - Verhoeff algorithm for Aadhaar validation
 * - PAN format validation via regex
 * - String similarity for name matching
 * - Risk score calculation
 */

import { compareTwoStrings } from "string-similarity";

// ═══════════════════════════════════════════════════════════════
// VERHOEFF ALGORITHM (Aadhaar Number Validation)
// ═══════════════════════════════════════════════════════════════

const d: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const p: number[][] = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/**
 * Validates an Aadhaar number using the Verhoeff checksum algorithm.
 * @param aadhaar - 12-digit Aadhaar number string
 * @returns true if valid
 */
export function validateAadhaar(aadhaar: string): boolean {
  const cleaned = aadhaar.replace(/\s|-/g, "");
  if (!/^\d{12}$/.test(cleaned)) return false;

  let c = 0;
  const digits = cleaned.split("").map(Number).reverse();
  for (let i = 0; i < digits.length; i++) {
    c = d[c][p[i % 8][digits[i]]];
  }
  return c === 0;
}

// ═══════════════════════════════════════════════════════════════
// PAN VALIDATION (Regex)
// ═══════════════════════════════════════════════════════════════

/**
 * Validates an Indian PAN number format.
 * Format: AAAAA9999A (5 letters, 4 digits, 1 letter)
 * 4th character indicates entity type (P=Person, C=Company, etc.)
 */
export function validatePAN(pan: string): boolean {
  const cleaned = pan.trim().toUpperCase();
  return /^[A-Z]{5}\d{4}[A-Z]$/.test(cleaned);
}

// ═══════════════════════════════════════════════════════════════
// GST VALIDATION (Regex)
// ═══════════════════════════════════════════════════════════════

/**
 * Basic GST number format validation.
 * Format: 2-digit state code + PAN + 1 digit + Z + 1 alphanumeric
 */
export function validateGST(gst: string): boolean {
  const cleaned = gst.trim().toUpperCase();
  return /^\d{2}[A-Z]{5}\d{4}[A-Z]\d[Z][A-Z0-9]$/.test(cleaned);
}

// ═══════════════════════════════════════════════════════════════
// NAME SIMILARITY
// ═══════════════════════════════════════════════════════════════

/**
 * Compares two names with normalization.
 * Returns similarity score between 0 and 1.
 */
export function nameSimilarity(name1: string, name2: string): number {
  const normalize = (n: string) =>
    n.toLowerCase().replace(/[^a-z\s]/g, "").replace(/\s+/g, " ").trim();
  return compareTwoStrings(normalize(name1), normalize(name2));
}

// ═══════════════════════════════════════════════════════════════
// RISK SCORE CALCULATION
// ═══════════════════════════════════════════════════════════════

export interface VerificationResult {
  aadhaarValid: boolean;
  panValid: boolean;
  nameSimilarityScore: number;
  riskScore: number;
  requiresManualReview: boolean;
}

const RISK_THRESHOLD = 0.4; // Above this = manual review

/**
 * Calculates risk score based on document validation results.
 * 
 * Scoring (0 = no risk, 1 = high risk):
 * - PAN invalid: +0.3
 * - Aadhaar invalid: +0.3
 * - Name mismatch: up to +0.4 (inversely proportional to similarity)
 */
export function calculateRiskScore(params: {
  aadhaarValid: boolean;
  panValid: boolean;
  nameSimilarityScore: number;
}): VerificationResult {
  let riskScore = 0;

  if (!params.panValid) riskScore += 0.3;
  if (!params.aadhaarValid) riskScore += 0.3;

  // Name mismatch contribution: if similarity is 0.9, risk = 0.04; if 0.5, risk = 0.2
  const nameMismatchRisk = (1 - params.nameSimilarityScore) * 0.4;
  riskScore += nameMismatchRisk;

  riskScore = Math.min(1, Math.round(riskScore * 100) / 100);

  return {
    aadhaarValid: params.aadhaarValid,
    panValid: params.panValid,
    nameSimilarityScore: params.nameSimilarityScore,
    riskScore,
    requiresManualReview: riskScore >= RISK_THRESHOLD,
  };
}

// ═══════════════════════════════════════════════════════════════
// DOCUMENT REQUIREMENTS PER BUSINESS TYPE
// ═══════════════════════════════════════════════════════════════

export type DocumentType = "aadhaar" | "pan" | "gst" | "tradeLicense";

export interface DocumentRequirement {
  type: DocumentType;
  label: string;
  required: boolean;
}

export function getRequiredDocuments(businessType: string): DocumentRequirement[] {
  switch (businessType) {
    case "INDIVIDUAL":
      return [
        { type: "aadhaar", label: "Aadhaar Card", required: true },
        { type: "pan", label: "PAN Card", required: true },
      ];
    case "SMALL_BUSINESS":
      return [
        { type: "aadhaar", label: "Aadhaar Card", required: true },
        { type: "pan", label: "PAN Card", required: true },
        { type: "gst", label: "GST Certificate", required: false },
      ];
    case "BRAND":
      return [
        { type: "aadhaar", label: "Aadhaar Card", required: true },
        { type: "pan", label: "PAN Card", required: true },
        { type: "gst", label: "GST Certificate", required: true },
      ];
    case "COMPANY":
      return [
        { type: "pan", label: "PAN Card", required: true },
        { type: "gst", label: "GST Certificate", required: true },
        { type: "tradeLicense", label: "Trade License", required: true },
      ];
    default:
      return [
        { type: "aadhaar", label: "Aadhaar Card", required: true },
        { type: "pan", label: "PAN Card", required: true },
      ];
  }
}
