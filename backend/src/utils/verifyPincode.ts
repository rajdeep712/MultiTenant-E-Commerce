import axios from "axios";
import { errorResponse, successResponse } from "./apiResponse.js";

export async function verifyIndianAddress(
  pinCode: string,
  city: string,
  state: string,
  district: string,
) {
  const { data } = await axios.get(
    `https://api.postalpincode.in/pincode/${pinCode}`,
  );

  if (!data || data[0]?.Status !== "Success" || !data[0]?.PostOffice?.length) {
    return errorResponse("Invalid pin code", "INVALID_PIN", 400);
  }

  const office = data[0].PostOffice[0];

  const districtMatches =
    office.District.toLowerCase().trim() === district.toLowerCase().trim();

  const stateMatches =
    office.State.toLowerCase().trim() === state.toLowerCase().trim();

  if (!districtMatches) {
    return errorResponse(
      "PIN code does not belong to the selected district",
      "INVALID_PIN",
      400,
    );
  }

  if (!stateMatches) {
    return errorResponse(
      "PIN code does not belong to the selected state",
      "INVALID_PIN",
      400,
    );
  }

  return successResponse("Valid pin.");
}
