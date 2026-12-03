import { AppError } from '../../shared/errors/app-error.js';
import type { NotebookCache } from '../../shared/storage/notebook-cache.js';
import { nextId } from '../../shared/storage/counter.js';
import { Note } from '../notes/note.domain.js';
import { NoteBook } from './notebook.domain.js';
import { NoteBookModel } from './notebook.model.js';
const hydrate = (d: any) => new NoteBook({ id: d.id, name: d.name, ownerId: d.ownerId, notes: d.notes.map((n: any) => new Note(n)) });
export class NotebookService {
  constructor(private readonly cache: NotebookCache) {}
  async list(ownerId: number) { const hit = await this.cache.get(ownerId); if (hit) return hit; const items = await NoteBookModel.find({ ownerId }).select('id name').lean(); const result = items.map((b) => ({ id: b.id, name: b.name })); await this.cache.set(ownerId, result); return result; }
  async create(ownerId: number, name: string) { const book = new NoteBook({ id: await nextId('notebook'), name, ownerId }); await NoteBookModel.create({ id: book.id, name, ownerId, notes: [] }); await this.cache.invalidate(ownerId); return book; }
  async get(bookId: number | string | string[], actorId: number, admin = false) { const doc = await NoteBookModel.findOne({ id: Number(bookId) }).lean(); if (!doc || (!admin && doc.ownerId !== actorId)) throw new AppError(404, 'NOTEBOOK_NOT_FOUND', 'Notebook not found'); return hydrate(doc); }
  async rename(bookId: number | string | string[], ownerId: number, name: string) { const id=Number(bookId); const book = await this.get(id, ownerId); book.rename(name); const result = await NoteBookModel.updateOne({ id, ownerId }, { $set: { name } }); if (result.modifiedCount !== 1) throw new AppError(409, 'CONFLICT', 'Concurrent notebook update'); await this.cache.invalidate(ownerId); return book; }
  async delete(bookId: number | string | string[], ownerId: number) { const id=Number(bookId); const book = await this.get(id, ownerId); book.dispose(); await NoteBookModel.deleteOne({ id, ownerId }); await this.cache.invalidate(ownerId); return book; }
  async addNote(bookId: number | string | string[], actorId: number, title: string, content: string) { const id=Number(bookId); const book = await this.get(id, actorId); const note = new Note({ id: await nextId('note'), title, content, userId: actorId }); book.addNote(note); const result = await NoteBookModel.updateOne({ id, ownerId: actorId, 'notes.99': { $exists: false } }, { $push: { notes: note } }); if (result.modifiedCount !== 1) throw new AppError(409, 'CONFLICT', 'Notebook changed concurrently'); return note; }
  async updateNote(bookId: number, noteId: number, actorId: number, changes: { title?: string; content?: string }, admin = false) { const book = await this.get(bookId, actorId, admin); const note = book.getNote(noteId); if (!note) throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found'); note.update(changes); const result = await NoteBookModel.updateOne({ id: bookId, 'notes.id': noteId }, { $set: Object.fromEntries(Object.entries(changes).map(([k, v]) => [`notes.$.${k}`, v])) }); if (!result.modifiedCount) throw new AppError(409, 'CONFLICT', 'Concurrent note update'); return note; }
  async removeNote(bookId: number | string | string[], noteId: number | string | string[], actorId: number, admin = false) { const id=Number(bookId), noteIdNumber=Number(noteId); const book = await this.get(id, actorId, admin); if (!book.removeNote(noteIdNumber)) throw new AppError(404, 'NOTE_NOT_FOUND', 'Note not found'); await NoteBookModel.updateOne({ id }, { $pull: { notes: { id: noteIdNumber } } }); }
}
