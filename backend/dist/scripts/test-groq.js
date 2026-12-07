import fs from "fs";
import path from "path";
import Groq from "groq-sdk";
import dotenv from "dotenv";
dotenv.config();
const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});
async function main() {
    try {
        const imagePath = path.resolve(process.cwd(), "bank_proof.jpg");
        const imageBuffer = fs.readFileSync(imagePath);
        const base64Image = imageBuffer.toString("base64");
        const response = await groq.chat.completions.create({
            model: "qwen/qwen3.6-27b", // replace with your model
            temperature: 0,
            response_format: { type: "json_object" },
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: `
You are an OCR extraction system.

Analyze the bank proof document.

The document may be:
- cancelled cheque
- passbook page
- bank statement


First determine if the image is readable.

Mark image unreadable if:
- blurry
- cropped
- glare hides important information
- Bank Account number cannot be confidently extracted
- card is partially visible
- image is not a Valid document to get bank Account number

Extract:
- accountNumber

Do not guess values.

Return ONLY valid JSON.

Readable response:

{
  "isReadable": true,
  "quality": "GOOD",
  "qualityReason": null,
  "data": {
    "accountNumber": "923408192749243439"
  }
}

unreadable response: 

{
  "isReadable": false,
  "quality": "BLUR",
  "qualityReason": "Account number not readable",
  "data": null
}

"quality" can take 3 values 
- GOOD  , if document is correct and readable
- BLUR  , if document is correct but Account number is not visible clearly
- WRONG_DOC  , if the document is not a Valid document to extract bank account number
`,
                        },
                        {
                            type: "image_url",
                            image_url: {
                                url: `data:image/jpeg;base64,${base64Image}`,
                            },
                        },
                    ],
                },
            ],
        });
        console.log(JSON.parse(response.choices[0].message.content));
    }
    catch (error) {
        console.error(error);
    }
}
main();
