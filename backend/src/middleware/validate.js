import { ApiError } from '../utils/ApiError.js';

// validate({ body, query, params }) with zod schemas. Parsed values replace the originals.
export const validate = (schemas) => (req, res, next) => {
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const r = schemas[part].safeParse(req[part]);
    if (!r.success) return next(new ApiError(400, 'Validation failed', r.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }))));
    if (part === 'query') Object.defineProperty(req, 'query', { value: r.data, writable: true });
    else req[part] = r.data;
  }
  next();
};
