export function errorHandler(err, req, res, next) {
    let statusCode = err.statusCode || 500
    let message = err.message || 'Internal server error'

    // Handle JWT errors specifically
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401
        message = 'Invalid token'
    } else if (err.name === 'TokenExpiredError') {
        statusCode = 401
        message = 'Token expired'
    }

    // Never leak stack traces in production
    if (process.env.NODE_ENV === 'development') {
        console.error('[ERROR]', err.stack)
    }

    res.status(statusCode).json({
        success: false,
        message,
        // Expose stack only in dev
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    })
}