import { BadRequestError } from './errors';
export const validate = (schema) => (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success)
        return next(new BadRequestError(parsed.error.errors.map(e => e.message).join(', ')));
    req.body = parsed.data;
    next();
};
