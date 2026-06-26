// logger.js
import pino from "pino"

// Configure your logger options here
export const logger = pino({
    level: process.env.LOG_LEVEL || 'info',
    // Optional: makes logs readable in development (requires pino-pretty package)
    transport: process.env.NODE_ENV !== 'production' ? { target: 'pino-pretty' } : undefined
});

