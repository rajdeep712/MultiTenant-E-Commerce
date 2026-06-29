import axios from "axios";
import { compareNames } from "./comparison.service.js";
import { RiskEngine } from "./riskEngine.service.js";

export async function verifyBrand(
  application: any,
  extracted: Record<string, any>,
  riskEngine: RiskEngine,
) {
  const extraInfo = application.extraInfo as any;
  const bankDetails = application.bankDetails as any;

  const pan = extracted.PAN;
  const gst = extracted.GST;
  const bank = extracted.BANK_PROOF;
  const tc = extracted.TRADEMARK_CERTIFICATE
    ? extracted.TRADEMARK_CERTIFICATE
    : undefined;

  // Just write these conditions - No chance of it ever happening
  if (!pan) {
    riskEngine.add(
      50,
      "PAN number could not be extracted. Provide a more cleaner and cropped scanned Image of PAN card.",
    );

    return;
  }
  if (!bank) {
    riskEngine.add(
      50,
      "Bank account number could not be extracted. Provide a more cleaner and cropped scanned Image of bank proof.",
    );
    return;
  }
  if (!gst) {
    riskEngine.add(
      50,
      "GST number could not be extracted. Provide a more cleaner and cropped scanned Image of GST.",
    );
    return;
  }

  if (pan.panNumber !== extraInfo.panNumber) {
    riskEngine.add(
      50,
      `PAN number mismatch. You entered ${extraInfo.panNumber} during form filling and our system finds ${pan.panNumber} in your PAN card.`,
    );
  }

  const similarity = compareNames(pan.holderName, extraInfo.legalEntityName);

  if (similarity < 0.8) {
    riskEngine.add(
      30,
      `PAN holder name mismatch. You entered ${extraInfo.legalEntityName} as legal entity name during form filling and our system finds ${pan.holderName} in the PAN card.`,
    );
  }

  ///// GST and PAN number cross check
  if (gst?.gstNumber && gst.gstNumber !== extraInfo.gstNumber) {
    riskEngine.add(
      25,
      `GST number mismatch. You entered ${extraInfo.gstNumber} during form filling and our system finds ${gst.gstNumber} in your GST certificate.`,
    );
  }

  if (
    gst?.gstNumber &&
    gst.gstNumber.substring(2, 12) !== extraInfo.panNumber
  ) {
    riskEngine.add(
      50,
      "GST PAN mismatch. GST number is not registered with your entered PAN number.",
    );
  }

  if (compareNames(gst?.legalName, extraInfo.legalEntityName) < 0.8) {
    riskEngine.add(
      15,
      `GST legal name mismatch. You entered ${extraInfo.businessName} as business name during form filling and our system finds ${gst?.legalName} in your GST Certificate.`,
    );
  }

  if (bank.accountNumber !== bankDetails.accountNumber) {
    riskEngine.add(
      25,
      `Bank Account number mismatch. You entered ${bankDetails.accountNumber} during form filling and our system finds ${bank.accountNumber} in your Bank proof.`,
    );
  }

  //Trademark Certificate
  if (tc && tc.tcNumber !== extraInfo.trademarkNumber) {
    riskEngine.add(-25, `Trademark Certificate is valid.`);
  }




  // GST fetch from API
  // Check GSTIN from API
  const response = await axios.get(`http://sheet.gstincheck.co.in/check/${process.env.GSTIN_API_KEY}/${extraInfo.gstNumber}`).catch((error) => null);

  if (response && response?.data) {
    if (!response.data.flag) {
      riskEngine.add(
        80,
        "GSTIN was not found in Government records.",
      );

      return;
    }

    const govt = response.data;

    // --------------------------
    // GST Status
    // --------------------------
    switch (govt.sts?.toLowerCase()) {
      case "active":
        riskEngine.add(-10, "GST is active.");
        break;

      case "cancelled":
        riskEngine.add(
          60,
          "GST registration is cancelled.",
        );
        break;

      case "suspended":
        riskEngine.add(
          80,
          "GST registration is suspended.",
        );
        break;

      default:
        riskEngine.add(
          25,
          `GST status is ${govt.sts}.`,
        );
    }



    if (govt.data.tradeName && compareNames(govt.data.tradeName, extraInfo.legalEntityName) < 0.8) {
      riskEngine.add(
        30,
        `GST trade Name mismatch. You entered ${extraInfo.legalEntityName} as your business name during form filling and GST records shows ${govt.data.tradeName} as your business name.`,
      );
    }
  }
}
