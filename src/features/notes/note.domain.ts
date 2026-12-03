import { AppError } from '../../shared/errors/app-error.js';
export interface Attachment { key: string; displayName: string; size: number; contentType: 'application/pdf'; }
export class Note {
  public readonly id: number; public title: string; public content: string; public readonly userId: number; public attachment?: Attachment;
  constructor({ id, title, content, userId, attachment }: { id: number; title: string; content: string; userId: number; attachment?: Attachment }) {
    if (!title.trim() || title.length > 120 || content.length > 10_000) throw new AppError(400, 'INVALID_NOTE', 'Invalid note title or content');
    this.id = id; this.title = title; this.content = content; this.userId = userId; this.attachment = attachment;
  }
  preview(): string { return this.content.length > 80 ? `${this.content.slice(0, 80)}…` : this.content; }
  update(input: { title?: string; content?: string }): void { if (input.title !== undefined) this.title = input.title; if (input.content !== undefined) this.content = input.content; if (!this.title.trim() || this.title.length > 120 || this.content.length > 10_000) throw new AppError(400, 'INVALID_NOTE', 'Invalid note title or content'); }
}
