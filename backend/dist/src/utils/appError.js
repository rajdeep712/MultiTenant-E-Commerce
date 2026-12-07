export class AppError extends Error {
    statusCode;
    errorCode;
    constructor(message, errorCode, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.errorCode = errorCode;
        Error.captureStackTrace(this, this.constructor);
    }
}
