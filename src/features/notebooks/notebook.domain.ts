import { AppError } from '../../shared/errors/app-error.js';
import { Storage } from '../../shared/storage/storage.js';
import { Note } from '../notes/note.domain.js';
export class NoteBook {
  public readonly id: number; public name: string; public readonly ownerId: number; private readonly notes = new Storage<Note>();
  constructor({ id, name, ownerId, notes = [] }: { id: number; name: string; ownerId: number; notes?: Note[] }) { if (!name.trim() || name.length > 100) throw new AppError(400, 'INVALID_NOTEBOOK', 'Invalid notebook name'); this.id = id; this.name = name; this.ownerId = ownerId; notes.forEach((note) => this.addNote(note)); }
  addNote(note: Note): void { if (note.userId !== this.ownerId) throw new AppError(403, 'AUTHOR_MISMATCH', 'Note author must own notebook'); if (this.notes.getAllItems().length >= 100) throw new AppError(413, 'NOTE_LIMIT', 'Notebook note limit reached'); this.notes.addItem(note); }
  getNotes(): Note[] { return this.notes.getAllItems(); }
  getNote(noteId: number | string | string[]): Note | undefined { return this.notes.getAllItems().find((note) => note.id === Number(noteId)); }
  removeNote(noteId: number): Note | undefined { return this.notes.removeItem((note) => note.id === noteId); }
  rename(name: string): void { if (!name.trim() || name.length > 100) throw new AppError(400, 'INVALID_NOTEBOOK', 'Invalid notebook name'); this.name = name; }
  dispose(): void { this.notes.clear(); }
}
