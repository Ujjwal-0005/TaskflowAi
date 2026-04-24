// asyncHandler.js — wraps every async controller, auto-forwards errors
export const asyncHandler = (fn) => (req, res, next) =>
    Promise.resolve(fn(req, res, next)).catch(next)

// Usage in any controller:
// export const getTask = asyncHandler(async (req, res) => { ... })


// apiError.js — structured error with HTTP status code
export class ApiError extends Error {
    constructor(statusCode, message) {
        super(message)
        this.statusCode = statusCode
        this.name = 'ApiError'
        Error.captureStackTrace(this, this.constructor)
    }
}

// apiResponse.js — consistent success shape across all endpoints
export class ApiResponse {
    constructor(statusCode, data, message = 'Success') {
        this.success = statusCode < 400
        this.statusCode = statusCode
        this.message = message
        this.data = data
    }
}