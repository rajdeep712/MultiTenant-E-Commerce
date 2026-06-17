import { ServiceResponse } from "../types/api.js";

export const successResponse = <T>(
  message: string,
  data?: T,
  statusCode = 200,
): ServiceResponse<T> => ({
  success: true,
  statusCode,
  message,
  data,
});

export const errorResponse = <T>(
  message: string,
  errorCode: string,
  statusCode = 400,
  data?: T,
): ServiceResponse<T> => ({
  success: false,
  statusCode,
  message,
  errorCode,
  data,
});
