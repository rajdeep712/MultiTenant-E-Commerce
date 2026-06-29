export const PAN_PROMPT = `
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
`;

export const GST_PROMPT = `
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

Return ONLY JSON.

Extract:
- GST Number
- Trade name of Business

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

"quality" can take 3 values 
- GOOD  , if document is correct and readable
- BLUR  , if document is correct but panNumber and holderName is not visible clearly
- WRONG_DOC  , if the document is not a pan Card
`;

export const BANK_PROOF_PROMPT = `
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
`;

export const TRADE_LICENSE_PROMPT = `
You are an OCR extraction system.

Analyze the Trade License.

Extract:
- tradeLicenseNumber

First determine if the image is readable.

Mark image unreadable if:
- blurry
- cropped
- glare hides important information
- PAN number cannot be confidently extracted
- card is partially visible
- image is not a Trade License Certificate

Return ONLY JSON.

Readable response :

{
  "isReadable": true,
  "quality": "GOOD",
  "qualityReason": null,
  "data": {
    "tradeLicenseNumber": "TL123456"
  }
}

Unreadable response:

{
  "isReadable": false,
  "quality": "BLUR",
  "qualityReason": "Trade License Number not readable",
  "data": null
}


"quality" can take 3 values
- GOOD  , if document is correct and readable
- BLUR  , if document is correct but Trade License Number is not visible clearly
- WRONG_DOC  , if the document is not a Trade License
`;

export const TRADEMARK_PROMPT = `
You are an OCR extraction system.

Analyze the Trademark Certificate.

Extract:
- trademarkNumber

First determine if the image is readable.

Mark image unreadable if:
- blurry
- cropped
- glare hides important information
- PAN number cannot be confidently extracted
- card is partially visible
- image is not a Trademark certificate

Return ONLY JSON.

Readable response:

{
  "isReadable": true,
  "quality": "GOOD",
  "qualityReason": null,
  "data": {
    "trademarkNumber": "TM123456"
  }
}

Unreadable response:

{
  "isReadable": false,
  "quality": "BLUR",
  "qualityReason": "Trademark Number not readable",
  "data": null
}


"quality" can take 3 values
- GOOD  , if document is correct and readable
- BLUR  , if document is correct but Trade License Number is not visible clearly
- WRONG_DOC  , if the document is not a Trade License
`;

export const COI_PROMPT = `
You are an OCR extraction system.

Analyze the Certificate of Incorporation.

Extract:
- CIN

First determine if the image is readable.

Mark image unreadable if:
- blurry
- cropped
- glare hides important information
- PAN number cannot be confidently extracted
- card is partially visible
- image is not a Certificate of Incorporation

Return ONLY JSON.

Readable response:

{
  "isReadable": true,
  "quality": "GOOD",
  "qualityReason": null,
  "data": {
    "cin": "U12345MH2025PTC123456"
  }
}

Unreadable response:

{
  "isReadable": false,
  "quality": "BLUR",
  "qualityReason": "CIN not readable",
  "data": null
}


"quality" can take 3 values
- GOOD  , if document is correct and readable
- BLUR  , if document is correct but CIN is not visible clearly
- WRONG_DOC  , if the document is not a Certificate of Incorporation
`;
