import { Schema, model } from 'mongoose';
const userSchema = new Schema({ id: { type: Number, required: true, unique: true }, name: { type: String, required: true }, email: { type: String, required: true, unique: true, lowercase: true, trim: true }, passwordHash: { type: String, required: true }, phone: { type: String, required: true }, age: { type: Number, required: true }, role: { type: String, enum: ['user', 'admin'], default: 'user' } }, { timestamps: true });
export const UserModel = model('User', userSchema);
