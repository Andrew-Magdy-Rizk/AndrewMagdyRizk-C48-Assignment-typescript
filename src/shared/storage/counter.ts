import { Schema, model } from 'mongoose';
const counterSchema = new Schema({ _id: String, value: { type: Number, default: 0 } });
const Counter = model('Counter', counterSchema);
export async function nextId(name: string): Promise<number> { const result = await Counter.findByIdAndUpdate(name, { $inc: { value: 1 } }, { new: true, upsert: true }); return result.value; }
