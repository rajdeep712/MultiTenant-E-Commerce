import axios from "axios";
import { compareNames } from "./comparison.service.js";
import { RiskEngine } from "./riskEngine.service.js";

const cinStateMap: Record<string, string> = {
  AN: "Andaman and Nicobar Islands",
  AP: "Andhra Pradesh",
  AR: "Arunachal Pradesh",
  AS: "Assam",
  BR: "Bihar",
  CH: "Chandigarh",
  CG: "Chhattisgarh",
  DN: "Dadra and Nagar Haveli and Daman and Diu",
  DL: "Delhi",
  GA: "Goa",
  GJ: "Gujarat",
  HR: "Haryana",
  HP: "Himachal Pradesh",
  JK: "Jammu and Kashmir",
  JH: "Jharkhand",
  KA: "Karnataka",
  KL: "Kerala",
  LA: "Ladakh",
  LD: "Lakshadweep",
  MP: "Madhya Pradesh",
  MH: "Maharashtra",
  MN: "Manipur",
  ML: "Meghalaya",
  MZ: "Mizoram",
  NL: "Nagaland",
  OR: "Odisha",
  PY: "Puducherry",
  PB: "Punjab",
  RJ: "Rajasthan",
  SK: "Sikkim",
  TN: "Tamil Nadu",
  TG: "Telangana",
  TR: "Tripura",
  UP: "Uttar Pradesh",
  UR: "Uttarakhand",
  WB: "West Bengal",
};

export async function verifyCompany(
  application: any,
  extracted: Record<string, any>,
  riskEngine: RiskEngine,
) {
  const extraInfo = application.extraInfo as any;
  const bankDetails = application.bankDetails as any;
  const address = application.businessAddress as any;

  const pan = extracted.PAN;
  const gst = extracted.GST;
  const tl = extracted.TRADE_LICENSE;
  const coi = extracted.COI;
  const bank = extracted.BANK_PROOF;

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
  if (!coi) {
    riskEngine.add(
      50,
      "CIN could not be extracted. Provide a more cleaner and cropped scanned Image of COI.",
    );
    return;
  }
  if (!tl) {
    riskEngine.add(
      50,
      "Trade License number could not be extracted. Provide a more cleaner and cropped scanned Image of Trade License.",
    );
    return;
  }

  if (pan.panNumber !== extraInfo.panNumber) {
    riskEngine.add(
      50,
      `PAN number mismatch. You entered ${extraInfo.panNumber} during form filling and our system finds ${pan.panNumber} in the PAN card.`,
    );
  }

  const similarity = compareNames(pan.holderName, extraInfo.companyLegalName);

  if (similarity < 0.8) {
    riskEngine.add(
      30,
      `PAN name mismatch. You entered ${extraInfo.legalEntityName} as Company Legal name during form filling and our system finds ${pan.holderName} in the PAN card.`,
    );
  }

  ///// GST and PAN number cross check
  if (gst?.gstNumber && gst.gstNumber !== extraInfo.gstNumber) {
    riskEngine.add(
      25,
      `GST number mismatch. You entered ${extraInfo.gstNumber} during form filling and our system finds ${gst.gstNumber} in the GST certificate.`,
    );
  }

  if (
    gst?.gstNumber &&
    gst.gstNumber.substring(2, 12) !== extraInfo.panNumber
  ) {
    riskEngine.add(
      50,
      "GST PAN mismatch. GST number is not registered with entered PAN number.",
    );
  }

  if (compareNames(gst?.legalName, extraInfo.companyLegalName) < 0.8) {
    riskEngine.add(
      25,
      `GST legal name mismatch. You entered ${extraInfo.businessName} as business name during form filling and our system finds ${gst?.legalName} in your GST Certificate.`,
    );
  }

  if (bank.accountNumber !== bankDetails.accountNumber) {
    riskEngine.add(
      25,
      `Bank Account number mismatch. You entered ${bankDetails.accountNumber} during form filling and our system finds ${bank.accountNumber} in your Bank proof.`,
    );
  }

  // Check CIN number
  if (coi.cinNumber !== extraInfo.cinNumber) {
    riskEngine.add(
      50,
      `CIN number mismatch. You entered ${extraInfo.cinNumber} during form filling and our system finds ${coi.cinNumber} in the COI.`,
    );
  }

  if (cinStateMap[coi.cinNumber.substring(6, 8)] !== address.state) {
    riskEngine.add(
      30,
      `CIN number is not registered in the business address you mentioned.`,
    );
  }

  // check trade license number
  if (tl.tradeLicenseNumber !== extraInfo.tradeLicenseNumber) {
    riskEngine.add(
      30,
      `Trade License number mismatch. You entered ${extraInfo.tradeLicenseNumber} during form filling and our system finds ${tl.tradeLicenseNumber} in the Trade License.`,
    );
  }




  // GST Fetch API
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


    if (govt.data.tradeName && compareNames(govt.data.tradeName, extraInfo.companyLegalName) < 0.8) {
      riskEngine.add(
        30,
        `GST trade Name mismatch. You entered ${extraInfo.companyLegalName} as your business name during form filling and GST records shows ${govt.data.tradeName} as your business name.`,
      );
    }
  }
}
