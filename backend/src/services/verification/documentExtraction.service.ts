import axios from "axios";
import { groq } from "../../integrations/groq/groq.client.js";
import {
  BANK_PROOF_PROMPT,
  COI_PROMPT,
  GST_PROMPT,
  PAN_PROMPT,
  TRADE_LICENSE_PROMPT,
  TRADEMARK_PROMPT,
} from "../../integrations/groq/documentPrompts.js";

function getPrompt(documentType: string) {
  switch (documentType) {
    case "PAN":
      return PAN_PROMPT;

    case "GST":
      return GST_PROMPT;

    case "BANK_PROOF":
      return BANK_PROOF_PROMPT;

    case "COI":
      return COI_PROMPT;

    case "TRADE_LICENSE":
      return TRADE_LICENSE_PROMPT;

    case "TRADEMARK_CERTIFICATE":
      return TRADEMARK_PROMPT;

    default:
      throw new Error(`Unsupported document type: ${documentType}`);
  }
}

export async function extractDocumentData(
  documentType: string,
  imageUrl: string,
  mimeType: string,
) {
  const prompt = getPrompt(documentType);

  const imageResponse = await axios.get(imageUrl, {
    responseType: "arraybuffer",
  });

  const base64Image = Buffer.from(imageResponse.data).toString("base64");

  const completion = await groq.chat.completions.create({
    model: "qwen/qwen3.6-27b",

    temperature: 0,

    response_format: {
      type: "json_object",
    },

    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: prompt,
          },
          {
            type: "image_url",
            image_url: {
              url: `data:${mimeType || "image/jpeg"};base64,${base64Image}`,
            },
          },
        ],
      },
    ],
  });

  const content = completion.choices[0]?.message?.content;

  if (!content) {
    throw new Error("Empty Groq response");
  }

  return JSON.parse(content);
}
