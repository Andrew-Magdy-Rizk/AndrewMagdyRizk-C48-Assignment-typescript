import { AppError } from '../../shared/errors/app-error.js';
import type { NoteBook } from '../notebooks/notebook.domain.js';

export type UserRole = 'user' | 'admin';
export interface UserProps { id: number; name: string; email: string; passwordHash: string; phone: string; age: number; role?: UserRole; }
export class User {
  public readonly id: number;
  public name: string;
  public readonly email: string;
  private passwordHash: string;
  public phone: string;
  public age: number;
  public readonly role: UserRole;
  private readonly notebooks = new Set<NoteBook>();
  constructor(props: UserProps) {
    if (!Number.isInteger(props.age) || props.age < 18 || props.age > 60) throw new AppError(400, 'INVALID_AGE', 'Age must be an integer from 18 to 60');
    this.id = props.id; this.name = props.name; this.email = props.email; this.passwordHash = props.passwordHash; this.phone = props.phone; this.age = props.age; this.role = props.role ?? 'user';
  }
  protected publicInfo(): { id: number; name: string; email: string; phone: string; age: number; role: UserRole } { return { id: this.id, name: this.name, email: this.email, phone: this.phone, age: this.age, role: this.role }; }
  displayInfo(): string { const p = this.publicInfo(); return `${p.name} (${p.email}), age ${p.age}`; }
  getPasswordHash(): string { return this.passwordHash; }
  attachNotebook(book: NoteBook): void { this.notebooks.add(book); }
  detachNotebook(book: NoteBook): void { this.notebooks.delete(book); }
  getNotebooks(): NoteBook[] { return [...this.notebooks]; }
  toPublic() { return this.publicInfo(); }
}
export class Admin extends User {
  constructor(props: UserProps) { super({ ...props, role: 'admin' }); }
  manageNotes<T>(operation: () => T): T { return operation(); }
}
