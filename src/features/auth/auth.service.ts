import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../shared/errors/app-error.js';
import { nextId } from '../../shared/storage/counter.js';
import { User, type UserRole } from '../users/user.domain.js';
import { UserModel } from '../users/user.model.js';
import { SessionModel } from './session.model.js';
const scrypt = (password: string, salt: string) => new Promise<Buffer>((resolve, reject) => crypto.scrypt(password, salt, 64, (e, key) => e ? reject(e) : resolve(key)));
const digest = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
export async function hashPassword(password: string): Promise<string> { const salt = crypto.randomBytes(16).toString('hex'); return `${salt}:${(await scrypt(password, salt)).toString('hex')}`; }
export async function verifyPassword(password: string, stored: string): Promise<boolean> { const [salt, value] = stored.split(':'); const candidate = await scrypt(password, salt); return crypto.timingSafeEqual(candidate, Buffer.from(value, 'hex')); }
export class AuthService {
  async register(input: { name: string; email: string; password: string; phone: string; age: number }): Promise<User> { const email = input.email.trim().toLowerCase(); if (await UserModel.exists({ email })) throw new AppError(409, 'EMAIL_EXISTS', 'Email already registered'); const user = new User({ id: await nextId('user'), ...input, email, passwordHash: await hashPassword(input.password) }); await UserModel.create({ ...user.toPublic(), passwordHash: user.getPasswordHash() }); return user; }
  async login(email: string, password: string) { const doc = await UserModel.findOne({ email: email.trim().toLowerCase() }).lean(); if (!doc || !(await verifyPassword(password, doc.passwordHash))) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid credentials'); return this.issue(doc.id, doc.role as UserRole); }
  private async issue(userId: number, role: UserRole) { const accessToken = jwt.sign({ sub: userId, role, type: 'access' }, env.ACCESS_TOKEN_SECRET, { algorithm: 'HS256', expiresIn: '15m' }); const refreshToken = jwt.sign({ sub: userId, role, type: 'refresh' }, env.REFRESH_TOKEN_SECRET, { algorithm: 'HS256', expiresIn: '7d' }); await SessionModel.create({ userId, digest: digest(refreshToken), expiresAt: new Date(Date.now() + 7 * 864e5) }); return { accessToken, refreshToken }; }
  async refresh(token: string) { let payload: jwt.JwtPayload; try { payload = jwt.verify(token, env.REFRESH_TOKEN_SECRET, { algorithms: ['HS256'] }) as jwt.JwtPayload; } catch { throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token'); } if (payload.type !== 'refresh' || typeof payload.sub !== 'number') throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token'); const result = await SessionModel.deleteOne({ digest: digest(token) }); if (result.deletedCount !== 1) throw new AppError(401, 'REFRESH_REUSED_OR_REVOKED', 'Refresh token was already used or revoked'); return this.issue(payload.sub, payload.role as UserRole); }
  async logout(token: string): Promise<void> { await SessionModel.deleteOne({ digest: digest(token) }); }
}
