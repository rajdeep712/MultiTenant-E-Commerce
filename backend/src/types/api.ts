export interface ServiceResponse<T = null> {
  success: boolean;
  statusCode: number;
  message: string;
  data?: T;
  errorCode?: string;
}