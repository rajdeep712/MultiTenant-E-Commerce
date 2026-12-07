export const successResponse = (message, data, statusCode = 200) => ({
    success: true,
    statusCode,
    message,
    data,
});
export const errorResponse = (message, errorCode, statusCode = 400, data) => ({
    success: false,
    statusCode,
    message,
    errorCode,
    data,
});
