import { BusinessType } from "../../generated/prisma/client.js";
import { DocumentRequirement } from "../types/document.js";

export function getRequiredDocuments(
  businessType: BusinessType,
): DocumentRequirement[] {
  switch (businessType) {
    case "INDIVIDUAL":
      return [
        {
          type: "pan",
          label: "PAN Card",
          required: true,
        },
        {
          type: "gst",
          label: "GST Certificate",
          required: false,
        },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
      ];

    case "SMALL_BUSINESS":
      return [
        {
          type: "pan",
          label: "PAN Card",
          required: true,
        },
        {
          type: "gst",
          label: "GST Certificate",
          required: true,
        },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
        {
          type: "tradeLicense",
          label: "Trade License",
          required: false,
        },
      ];

    case "BRAND":
      return [
        {
          type: "pan",
          label: "PAN Card",
          required: true,
        },
        {
          type: "gst",
          label: "GST Certificate",
          required: true,
        },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
        {
          type: "tradeCertificate",
          label: "Trademark Certificate",
          required: false,
        },
      ];

    case "COMPANY":
      return [
        {
          type: "pan",
          label: "PAN card",
          required: true,
        },
        {
          type: "gst",
          label: "GST Certificate",
          required: true,
        },
        {
          type: "tradeLicense",
          label: "Trade License",
          required: true,
        },
        {
          type: "bankProof",
          label: "Cancelled Cheque / Bank Statement",
          required: true,
        },
        {
          type: "COI",
          label: "Certificate Of Incorporation",
          required: true,
        },
      ];

    default:
      return [];
  }
}
