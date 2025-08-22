export class AppError extends Error {
    status = 500;
    constructor(message, status = 500) {
        super(message);
        this.status = status;
    }
}
export class NotFoundError extends AppError {
    constructor(message = 'Not Found') { super(message, 404); }
}
export class BadRequestError extends AppError {
    constructor(message = 'Bad Request') { super(message, 400); }
}
