import axios from "axios";

export const verifyGSTIN = async (GSTIN: string) => {
    const response = await axios
        .get(
            `http://sheet.gstincheck.co.in/check/${process.env.GSTIN_API_KEY}/${GSTIN}`,
        )
        .catch((error) => {
            console.log(error)
            return { error: "Error from API" };
        });

    return response;
};
