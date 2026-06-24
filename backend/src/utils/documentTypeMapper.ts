import { SellerDocumentType } from "../../generated/prisma/client.js";

export const documentTypeMap: Record<string, SellerDocumentType> = {
  pan: "PAN",

  gst: "GST",

  bankProof: "BANK_PROOF",

  tradeLicense: "TRADE_LICENSE",

  tradeCertificate: "TRADEMARK_CERTIFICATE",

  COI: "COI",
};
