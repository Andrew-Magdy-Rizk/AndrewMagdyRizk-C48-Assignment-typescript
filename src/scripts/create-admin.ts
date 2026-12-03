import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { nextId } from '../shared/storage/counter.js';
import { hashPassword } from '../features/auth/auth.service.js';
import { UserModel } from '../features/users/user.model.js';
await mongoose.connect(env.MONGODB_URI);
if (!env.ADMIN_NAME || !env.ADMIN_EMAIL || !env.ADMIN_PASSWORD || !env.ADMIN_PHONE || !env.ADMIN_AGE) throw new Error('Set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PHONE and ADMIN_AGE');
await UserModel.updateOne({ email: env.ADMIN_EMAIL.toLowerCase() }, { $setOnInsert: { id: await nextId('user'), name: env.ADMIN_NAME, email: env.ADMIN_EMAIL.toLowerCase(), passwordHash: await hashPassword(env.ADMIN_PASSWORD), phone: env.ADMIN_PHONE, age: env.ADMIN_AGE, role: 'admin' } }, { upsert: true });
await mongoose.disconnect();
