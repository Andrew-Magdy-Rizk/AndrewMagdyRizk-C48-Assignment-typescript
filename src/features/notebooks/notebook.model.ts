import { Schema, model } from 'mongoose';
const attachmentSchema = new Schema({ key: String, displayName: String, size: Number, contentType: String }, { _id: false });
const noteSchema = new Schema({ id: { type: Number, required: true }, title: { type: String, required: true, maxlength: 120 }, content: { type: String, required: true, maxlength: 10000 }, userId: { type: Number, required: true }, attachment: attachmentSchema }, { _id: false });
const bookSchema = new Schema({ id: { type: Number, required: true, unique: true }, name: { type: String, required: true, maxlength: 100 }, ownerId: { type: Number, required: true, index: true }, notes: { type: [noteSchema], default: [] } }, { timestamps: true, optimisticConcurrency: true });
export const NoteBookModel = model('NoteBook', bookSchema);
