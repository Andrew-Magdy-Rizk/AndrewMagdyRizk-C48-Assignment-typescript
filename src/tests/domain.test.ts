import test from 'node:test'; import assert from 'node:assert/strict';
<<<<<<< HEAD
import { Admin, User } from '../features/users/user.domain.js'; import { NoteBook } from '../features/notebooks/notebook.domain.js'; import { Note } from '../features/notes/note.domain.js'; import { Storage } from '../shared/storage/storage.js';
const user = () => new User({ id: 1, name: 'A', email: 'a@x.com', passwordHash: 'h', phone: '1', age: 18 });
test('age boundaries and public display', () => { assert.throws(() => new User({ id: 1,name:'x',email:'x',passwordHash:'x',phone:'x',age:17 })); assert.equal(new User({id:1,name:'x',email:'x',passwordHash:'x',phone:'x',age:60}).displayInfo(), 'x (x), age 60'); assert.throws(() => new User({id:1,name:'x',email:'x',passwordHash:'x',phone:'x',age:61})); });
test('Storage is generic and returns a copy', () => { const s=new Storage<number>();s.addItem(1); const copy=s.getAllItems();copy.push(2);assert.deepEqual(s.getAllItems(),[1]); });
test('Admin inherits User and can manage a note operation', () => { const admin = new Admin({ id: 2, name: 'Admin', email: 'admin@x.com', passwordHash: 'h', phone: '2', age: 30 }); assert.equal(admin.displayInfo(), 'Admin (admin@x.com), age 30'); assert.equal(admin.manageNotes(() => 'managed'), 'managed'); });
test('a notebook adds and removes the notes it composes', () => { const n = new Note({ id: 5, title: 'Title', content: 'Content', userId: 1 }); const b = new NoteBook({ id: 2, name: 'Work', ownerId: 1 }); b.addNote(n); assert.deepEqual(b.getNotes(), [n]); assert.equal(b.removeNote(n.id), n); assert.deepEqual(b.getNotes(), []); });
=======
import { User } from '../features/users/user.domain.js'; import { NoteBook } from '../features/notebooks/notebook.domain.js'; import { Note } from '../features/notes/note.domain.js'; import { Storage } from '../shared/storage/storage.js';
const user = () => new User({ id: 1, name: 'A', email: 'a@x.com', passwordHash: 'h', phone: '1', age: 18 });
test('age boundaries and public display', () => { assert.throws(() => new User({ id: 1,name:'x',email:'x',passwordHash:'x',phone:'x',age:17 })); assert.equal(new User({id:1,name:'x',email:'x',passwordHash:'x',phone:'x',age:60}).displayInfo(), 'x (x), age 60'); assert.throws(() => new User({id:1,name:'x',email:'x',passwordHash:'x',phone:'x',age:61})); });
test('Storage is generic and returns a copy', () => { const s=new Storage<number>();s.addItem(1); const copy=s.getAllItems();copy.push(2);assert.deepEqual(s.getAllItems(),[1]); });
>>>>>>> ts/main
test('composition destroys notes while aggregation detachment preserves notebook', () => { const u=user();const b=new NoteBook({id:1,name:'b',ownerId:u.id});const n=new Note({id:1,title:'t',content:'x'.repeat(81),userId:u.id});b.addNote(n);u.attachNotebook(b);u.detachNotebook(b);assert.equal(b.getNotes()[0].preview().endsWith('…'),true);assert.equal(b.getNotes().length,1);b.dispose();assert.equal(b.getNotes().length,0); });
