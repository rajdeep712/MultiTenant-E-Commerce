import Tesseract from "tesseract.js";

export interface OcrResult {
  fullText: string;
  extractedName: string | null;
  extractedNumber: string | null;
}

/**
 * Extracts text from an image buffer using Tesseract OCR.
 */
async function extractText(buffer: Buffer): Promise<string> {
  const { data } = await Tesseract.recognize(buffer, "eng", {
    logger: () => {}, // suppress logs
  });
  return data.text;
}

/**
 * Extracts name and Aadhaar number from Aadhaar card image.
 */
export async function extractAadhaarData(buffer: Buffer): Promise<OcrResult> {
  const text = await extractText(buffer);

  // Extract 12-digit Aadhaar number (may have spaces: XXXX XXXX XXXX)
  const aadhaarMatch = text.match(/\d{4}\s?\d{4}\s?\d{4}/);
  const extractedNumber = aadhaarMatch
    ? aadhaarMatch[0].replace(/\s/g, "")
    : null;

  // Extract name - typically the first proper name-like line
  // Aadhaar cards have name after "Name" or as a prominent line
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  let extractedName: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Look for lines that are mostly alphabetic and look like names
    if (
      /^[A-Za-z\s]{3,40}$/.test(line) &&
      !/(government|india|unique|aadhaar|identification|authority|male|female|dob|address)/i.test(line)
    ) {
      extractedName = line;
      break;
    }
  }

  return { fullText: text, extractedName, extractedNumber };
}

/**
 * Extracts name and PAN number from PAN card image.
 */
export async function extractPanData(buffer: Buffer): Promise<OcrResult> {
  const text = await extractText(buffer);

  // PAN format: AAAAA9999A
  const panMatch = text.match(/[A-Z]{5}\d{4}[A-Z]/);
  const extractedNumber = panMatch ? panMatch[0] : null;

  // Extract name from PAN - typically the line after "Name" or a prominent name line
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  let extractedName: string | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip common PAN card labels
    if (
      /^[A-Za-z\s]{3,40}$/.test(line) &&
      !/(income|tax|department|govt|india|permanent|account|number|father|signature|date)/i.test(line)
    ) {
      extractedName = line;
      break;
    }
  }

  return { fullText: text, extractedName, extractedNumber };
}
