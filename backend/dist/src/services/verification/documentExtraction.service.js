import axios from "axios";
// import { groq } from "../../integrations/groq/groq.client.js";
import { BANK_PROOF_PROMPT, COI_PROMPT, GST_PROMPT, PAN_PROMPT, TRADE_LICENSE_PROMPT, TRADEMARK_PROMPT, } from "../../integrations/groq/documentPrompts.js";
import { ai } from "../../integrations/groq/gemini.js";
function getPrompt(documentType) {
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
export async function extractDocumentData(documentType, imageUrl, mimeType) {
    const prompt = getPrompt(documentType);
    const imageResponse = await axios.get(imageUrl, {
        responseType: "arraybuffer",
    });
    const base64Image = Buffer.from(imageResponse.data).toString("base64");
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: prompt,
                        },
                        {
                            inlineData: {
                                mimeType: mimeType || "image/jpeg",
                                data: base64Image,
                            },
                        },
                    ],
                },
            ],
            config: {
                temperature: 0,
                responseMimeType: "application/json",
            },
        });
        const content = response.text;
        if (!content) {
            return {
                isReadable: false,
                quality: "BLUR",
                qualityReason: "Empty response from Gemini",
                data: null,
            };
        }
        return JSON.parse(content);
    }
    catch (error) {
        return {
            isReadable: false,
            quality: "BLUR",
            qualityReason: error.message,
            data: null,
        };
    }
}
