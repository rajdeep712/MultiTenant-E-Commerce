import {
  BusinessType,
  SellerDocumentType,
} from "../../../generated/prisma/client.js";
import { extractDocumentData } from "./documentExtraction.service.js";

const requiredDocuments: Record<BusinessType, SellerDocumentType[]> = {
  INDIVIDUAL: ["PAN", "BANK_PROOF"],
  SMALL_BUSINESS: ["PAN", "BANK_PROOF", "BANK_PROOF"],
  BRAND: ["PAN", "GST", "BANK_PROOF"],
  COMPANY: ["PAN", "GST", "TRADE_LICENSE", "BANK_PROOF", "COI"],
};

export async function extractSubmissionDocuments(
  documents: any[],
  business_type: BusinessType,
) {
  const extracted: Record<string, any> = {};

  const issues: Record<string, any> = {};

  for (const document of documents) {
    const result = await extractDocumentData(
      document.documentType,
      document.cloudinaryUrl,
      document.mimeType,
    );

    if (!result.isReadable) {
      issues[document.documentType] = {
        quality: result.quality,

        reason: result.qualityReason,
      };

      // Check if the unreadable document is a required document
      if (requiredDocuments[business_type].includes(document.documentType)) {
        issues["reupload"] = true;
        break;
      }
    }

    extracted[document.documentType] = result.data;

    await new Promise(resolve => setTimeout(resolve, 1000));
  }



  return {
    extracted,
    issues,
  };
}
