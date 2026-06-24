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
    const imagePath = path.resolve(
      process.cwd(),
      "pan.jpg", // put any image here
    );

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

Analyze the PAN Card image.

First determine if the image is readable.

Mark image unreadable if:
- blurry
- cropped
- glare hides important information
- PAN number cannot be confidently extracted
- card is partially visible
- image is not a PAN card

Return ONLY valid JSON.

Readable response:

{
  "isReadable": true,
  "quality": "GOOD",
  "qualityReason": null,
  "data": {
    "panNumber": "ABCDE1234F",
    "holderName": "JOHN DOE"
  }
}

Unreadable response:

{
  "isReadable": false,
  "quality": "BLUR",
  "qualityReason": "PAN number is unreadable due to blur",
  "data": null
}

"quality" can take 3 values 
- GOOD  , if document is correct and readable
- BLUR  , if document is correct but panNumber and holderName is not visible clearly
- WRONG_DOC  , if the document is not a pan Card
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

    console.log(JSON.parse(response.choices[0].message.content!));
  } catch (error) {
    console.error(error);
  }
}

main();
