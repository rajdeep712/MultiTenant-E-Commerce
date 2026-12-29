import { AppError } from "../utils/appError.js";

export type ReturnReasonCodeValue =
  | "DAMAGED"
  | "DEFECTIVE"
  | "WRONG_ITEM"
  | "NOT_AS_DESCRIBED"
  | "MISSING_PARTS"
  | "CHANGED_MIND"
  | "ORDERED_WRONG";

export type ReturnFaultValue = "BUYER" | "SELLER";

export interface ReturnReasonOption {
  code: ReturnReasonCodeValue;
  label: string;
  fault: ReturnFaultValue;
}

export const RETURN_REASON_OPTIONS: readonly ReturnReasonOption[] = [
  { code: "DAMAGED", label: "Item arrived damaged", fault: "SELLER" },
  {
    code: "DEFECTIVE",
    label: "Item is defective or not working",
    fault: "SELLER",
  },
  {
    code: "WRONG_ITEM",
    label: "Wrong item or size received",
    fault: "SELLER",
  },
  {
    code: "NOT_AS_DESCRIBED",
    label: "Item does not match description",
    fault: "SELLER",
  },
  {
    code: "MISSING_PARTS",
    label: "Parts or accessories are missing",
    fault: "SELLER",
  },
  { code: "CHANGED_MIND", label: "Changed my mind", fault: "BUYER" },
  {
    code: "ORDERED_WRONG",
    label: "Ordered wrong item or size",
    fault: "BUYER",
  },
] as const;

const OPTION_BY_CODE = new Map(
  RETURN_REASON_OPTIONS.map((option) => [option.code, option]),
);

// Exact labels used before structured reasons were introduced.
const LEGACY_REASON_LABELS: Record<string, ReturnReasonCodeValue> = {
  "Item is damaged": "DAMAGED",
  "Item arrived damaged": "DAMAGED",
  "Item is defective or not working": "DEFECTIVE",
  "Wrong item received": "WRONG_ITEM",
  "Wrong item or size received": "WRONG_ITEM",
  "Item does not match description": "NOT_AS_DESCRIBED",
  "Parts or accessories are missing": "MISSING_PARTS",
  "Changed my mind": "CHANGED_MIND",
  "Ordered wrong item or size": "ORDERED_WRONG",
};

export interface ResolvedReturnReason {
  code: ReturnReasonCodeValue;
  fault: ReturnFaultValue;
  label: string;
  text: string;
  notes: string | null;
}

export interface RawReturnReasonInput {
  reasonCode?: unknown;
  notes?: unknown;
  reason?: unknown;
}

export const getReturnReasonOption = (
  code: ReturnReasonCodeValue,
): ReturnReasonOption => {
  const option = OPTION_BY_CODE.get(code);
  if (!option) {
    throw new AppError(
      "Choose a valid return reason.",
      "RETURN_REASON_INVALID",
      400,
    );
  }
  return option;
};

export const getReturnFault = (
  code: ReturnReasonCodeValue,
): ReturnFaultValue => getReturnReasonOption(code).fault;

const cleanNotes = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, 500);
  return trimmed.length > 0 ? trimmed : null;
};

/**
 * Resolves structured return reasons and, for rolling deployment compatibility,
 * the exact legacy reason strings previously accepted by the API.
 */
export const resolveReturnReasonInput = (
  input: RawReturnReasonInput,
): ResolvedReturnReason => {
  const rawCode =
    typeof input.reasonCode === "string"
      ? input.reasonCode.trim().toUpperCase()
      : "";

  if (rawCode) {
    const option = RETURN_REASON_OPTIONS.find(
      (entry) => entry.code === rawCode,
    );
    if (!option) {
      throw new AppError(
        "Choose a valid return reason.",
        "RETURN_REASON_INVALID",
        400,
      );
    }

    const notes = cleanNotes(input.notes);
    return {
      code: option.code,
      fault: option.fault,
      label: option.label,
      text: notes ? `${option.label} — ${notes}` : option.label,
      notes,
    };
  }

  const rawReason =
    typeof input.reason === "string"
      ? input.reason.trim().slice(0, 500)
      : "";
  if (!rawReason) {
    throw new AppError(
      "Choose a reason for the return.",
      "RETURN_REASON_REQUIRED",
      400,
    );
  }

  const prefix = rawReason.split(" — ")[0]?.trim() ?? "";
  const legacyCode = LEGACY_REASON_LABELS[prefix];
  if (!legacyCode) {
    throw new AppError(
      "Choose a valid return reason.",
      "RETURN_REASON_INVALID",
      400,
    );
  }

  const option = getReturnReasonOption(legacyCode);
  return {
    code: option.code,
    fault: option.fault,
    label: option.label,
    text: rawReason,
    notes: null,
  };
};
