import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../errors/app-error.js';
declare global { namespace Express { interface Request { actor?: { id: number; role: 'user' | 'admin' }; } } }
export function authenticate(req: Request, _res: Response, next: NextFunction): void { try { const token = req.headers.authorization?.replace(/^Bearer\s+/i, ''); if (!token) throw new AppError(401, 'UNAUTHENTICATED', 'Bearer access token required'); const payload = jwt.verify(token, env.ACCESS_TOKEN_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload; if (payload.type !== 'access' || typeof payload.sub !== 'number' || (payload.role !== 'user' && payload.role !== 'admin')) throw new Error(); req.actor = { id: payload.sub, role: payload.role }; next(); } catch { next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired access token')); } }
export function adminOnly(req: Request, _res: Response, next: NextFunction): void { if (req.actor?.role !== 'admin') return next(new AppError(403, 'ADMIN_REQUIRED', 'Admin role required')); next(); }
