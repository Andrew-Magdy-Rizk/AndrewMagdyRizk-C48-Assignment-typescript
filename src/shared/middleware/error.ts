import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/app-error.js';
export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => { if (error instanceof ZodError) return void res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: error.issues.map((i) => i.message).join(', ') } }); if (error instanceof AppError) return void res.status(error.status).json({ error: { code: error.code, message: error.message } }); if ((error as { code?: string }).code === 'LIMIT_FILE_SIZE') return void res.status(413).json({ error: { code: 'FILE_TOO_LARGE', message: 'PDF must not exceed 5 MiB' } }); res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error' } }); };
