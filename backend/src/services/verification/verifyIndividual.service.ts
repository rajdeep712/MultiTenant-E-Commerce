import { RiskEngine } from "./riskEngine.service.js";
import { compareNames } from "./comparison.service.js";

export function verifyIndividual(
  application: any,
  extracted: Record<string, any>,
  riskEngine: RiskEngine,
) {
  const extraInfo = application.extraInfo as any;
  const bankDetails = application.bankDetails as any;

  const pan = extracted.PAN;
  const bank = extracted.BANK_PROOF;
  const gst = extracted.GST ? extracted.GST : undefined;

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

  if (pan.panNumber !== extraInfo.panNumber) {
    riskEngine.add(
      50,
      `PAN number mismatch. You entered ${extraInfo.panNumber} during form filling and our system finds ${pan.panNumber} in your PAN card.`,
    );
  }

  const similarity = compareNames(pan.holderName, extraInfo.fullLegalName);

  if (similarity < 0.8) {
    riskEngine.add(
      30,
      `PAN holder name mismatch. You entered ${extraInfo.fullLegalName} as your legal name during form filling and our system finds ${pan.holderName} in your PAN card.`,
    );
  }

  if (bank.accountNumber !== bankDetails.accountNumber) {
    riskEngine.add(
      25,
      `Bank Account number mismatch. You entered ${bankDetails.accountNumber} during form filling and our system finds ${bank.accountNumber} in your Bank proof.`,
    );
  }

  //===============================OPTIONAL============================
  // Checking GST if it exists
  if (gst && gst.gstNumber === extraInfo.gstNumber) {
    riskEngine.add(-25, `GST Certificate is valid.`);
  }
  if (gst && gst.gstNumber.substring(2, 12) === extraInfo.panNumber) {
    riskEngine.add(-20, "GST is registred with the given PAN card.");
  }

}
