import axios from "axios";
import { verifyGSTIN } from "../../utils/verifyGSTIN.js";
import { compareNames } from "./comparison.service.js";
import { RiskEngine } from "./riskEngine.service.js";

export async function verifySmallBusiness(
  application: any,
  extracted: Record<string, any>,
  riskEngine: RiskEngine,
) {
  const extraInfo = application.extraInfo as any;
  const bankDetails = application.bankDetails as any;

  const pan = extracted.PAN;
  const gst = extracted.GST;
  const bank = extracted.BANK_PROOF;
  const tl = extracted.TRADE_LICENSE ? extracted.TRADE_LICENSE : undefined;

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

  const similarity = compareNames(pan.holderName, extraInfo.ownerName);

  if (similarity < 0.8) {
    riskEngine.add(
      30,
      `PAN holder name mismatch. You entered ${extraInfo.ownerName} as owner name during form filling and our system finds ${pan.holderName} in your PAN card.`,
    );
  }

  ///// GST and PAN number cross check
  if (gst?.gstNumber && gst.gstNumber !== extraInfo.gstNumber) {
    riskEngine.add(
      50,
      `GST number mismatch. You entered ${extraInfo.gstNumber} during form filling and our system finds ${gst.gstNumber} in your documents.`,
    );
  }

  if (
    gst?.gstNumber &&
    gst.gstNumber.substring(2, 12) !== extraInfo.panNumber
  ) {
    riskEngine.add(
      50,
      "GST PAN mismatch. GST number is registered with your entered PAN number.",
    );
  }

  if (compareNames(gst?.tradeName, extraInfo.businessName) < 0.8) {
    riskEngine.add(
      25,
      `GST legal name mismatch. You entered ${extraInfo.businessName} as business name during form filling and our system finds ${gst?.tradeName} in your GST Certificate.`,
    );
  }

  if (bank.accountNumber !== bankDetails.accountNumber) {
    riskEngine.add(
      25,
      `Bank Account number mismatch. You entered ${bankDetails.accountNumber} during form filling and our system finds ${bank.accountNumber} in your Bank proof.`,
    );
  }

  // check trade license number
  if (tl && tl.tradeLicenseNumber === extraInfo.tradeLicenseNumber) {
    riskEngine.add(-25, `Trade license is valid.`);
  }


  // Check GSTIN from API
  // const response = await axios.get(`http://sheet.gstincheck.co.in/check/${process.env.GSTIN_API_KEY}/${extraInfo.gstNumber}`).catch((error) => null);

  // if (response && response?.data) {
  //   if (!response.data.flag) {
  //     riskEngine.add(
  //       80,
  //       "GSTIN was not found in Government records.",
  //     );

  //     return;
  //   }

  //   const govt = response.data;

  //   // --------------------------
  //   // GST Status
  //   // --------------------------
  //   switch (govt.sts?.toLowerCase()) {
  //     case "active":
  //       riskEngine.add(-10, "GST is active.");
  //       break;

  //     case "cancelled":
  //       riskEngine.add(
  //         60,
  //         "GST registration is cancelled.",
  //       );
  //       break;

  //     case "suspended":
  //       riskEngine.add(
  //         80,
  //         "GST registration is suspended.",
  //       );
  //       break;

  //     default:
  //       riskEngine.add(
  //         25,
  //         `GST status is ${govt.sts}.`,
  //       );
  //   }

  //   if (govt.data.lgnm && compareNames(govt.data.lgnm, extraInfo.ownerName) < 0.8) {
  //     riskEngine.add(
  //       50,
  //       `GST Legal Name mismatch. You entered ${extraInfo.ownerName} as your name during form filling and GST records shows ${govt.data.lgnm} as your name.`,
  //     );
  //   }


  //   if (govt.data.tradeNam && compareNames(govt.data.tradeNam, extraInfo.businessName) < 0.8) {
  //     riskEngine.add(
  //       30,
  //       `GST trade Name mismatch. You entered ${extraInfo.businessName} as your business name during form filling and GST records shows ${govt.data.tradeNam} as your business name.`,
  //     );
  //   }
  // }
}
