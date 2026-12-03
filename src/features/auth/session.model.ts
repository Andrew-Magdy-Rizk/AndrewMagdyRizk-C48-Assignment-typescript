import { Schema, model } from 'mongoose';
const sessionSchema = new Schema({ userId: { type: Number, required: true, index: true }, digest: { type: String, required: true, unique: true }, expiresAt: { type: Date, required: true } }, { timestamps: true });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const SessionModel = model('Session', sessionSchema);
