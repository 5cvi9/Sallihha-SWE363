import AppError from "../utils/AppError.js";

export default function errorHandler(err, req, res, next) {
    if (res.headersSent) {
        return next(err);
    }

    let statusCode = 500;
    let code = "INTERNAL_ERROR";
    let message = "An unexpected server error occurred.";
    let fields;

    // Application and business rule errors
    if (err instanceof AppError) {
        statusCode = err.statusCode;
        code = err.code;
        message = err.message;
        fields = err.fields;
    }

    // Mongoose schema validation errors
    else if (err.name === "ValidationError") {
        statusCode = 400;
        code = "VALIDATION_ERROR";
        message = "Please check the submitted data.";

        fields = Object.fromEntries(
            Object.entries(err.errors).map(([field, error]) => [
                field,
                error.kind === "required"
                    ? "This field is required."
                    : "Invalid field value.",
            ])
        );
    }

    // Invalid MongoDB ObjectId
    else if (err.name === "CastError") {
        statusCode = 400;
        code = "INVALID_ID";
        message = "Invalid resource identifier.";
    }

    // MongoDB unique index violation
    else if (err.code === 11000) {
        statusCode = 409;
        code = "DUPLICATE_RESOURCE";
        message = "A conflicting record already exists.";
    }

    // Malformed JSON request
    else if (err.type === "entity.parse.failed") {
        statusCode = 400;
        code = "INVALID_JSON";
        message = "The request contains invalid JSON.";
    }

    // Request body exceeds size limit
    else if (err.type === "entity.too.large") {
        statusCode = 413;
        code = "PAYLOAD_TOO_LARGE";
        message = "The request body exceeds the allowed size.";
    }

    // Database connectivity errors
    else if (
        [
            "MongooseServerSelectionError",
            "MongoServerSelectionError",
            "MongoNetworkError",
            "MongoNotConnectedError",
        ].includes(err.name)
    ) {
        statusCode = 503;
        code = "DATABASE_UNAVAILABLE";
        message = "The database is temporarily unavailable.";
    }

    if (statusCode >= 500) {
        console.error("Server error:", err.name, code);

        if (process.env.NODE_ENV === "development") {
            console.error(err.stack);
        }
    }

    return res.status(statusCode).json({
        success: false,
        error: {
            code,
            message,
            ...(fields ? { fields } : {}),
        },
    });
}
