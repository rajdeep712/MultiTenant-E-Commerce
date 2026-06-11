import { ServiceResponse } from "../types/api.js";

export const successResponse = <T>(
  message: string,
  data?: T,
  statusCode = 200
): ServiceResponse<T> => ({
  success: true,
  statusCode,
  message,
  data,
});

export const errorResponse = (
  message: string,
  errorCode: string,
  statusCode = 400
): ServiceResponse => ({
  success: false,
  statusCode,
  message,
  errorCode,
});