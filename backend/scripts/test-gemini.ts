import { GoogleGenAI } from "@google/genai";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!,
});

async function main() {
    try {
        const imagePath = path.resolve(
            process.cwd(),
            "GSTIN.png", // Change to your image
        );

        const imageBuffer = fs.readFileSync(imagePath);

        const base64Image = imageBuffer.toString("base64");

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",

            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            text: `
You are an OCR extraction system.

Analyze the GST Registration Certificate.

First determine if the image is readable.

Mark image unreadable if:
- blurry
- cropped
- glare hides important information
- GSTIN cannot be confidently extracted
- card is partially visible
- image is not a GST certificate

Return ONLY valid JSON.

Extract:
- GST Number
- Trade Name of Business

Readable response:

{
  "isReadable": true,
  "quality": "GOOD",
  "qualityReason": null,
  "data": {
    "gstNumber": "22AAAAA0000A1Z5",
    "tradeName": "ABC ENTERPRISES"
  }
}

Unreadable response:

{
  "isReadable": false,
  "quality": "BLUR",
  "qualityReason": "GST number is unreadable",
  "data": null
}

"quality" can take only one of these values:
- GOOD
- BLUR
- WRONG_DOC
`,
                        },
                        {
                            inlineData: {
                                mimeType: "image/png", // change if using jpg/jpeg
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

        console.log(JSON.parse(response.text!));
    } catch (err) {
        console.error(err);
    }
}

main();