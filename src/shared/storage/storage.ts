export class Storage<T> {
  private readonly items: T[] = [];
  addItem(item: T): void { this.items.push(item); }
  removeItem(predicate: (item: T) => boolean): T | undefined {
    const index = this.items.findIndex(predicate);
    return index < 0 ? undefined : this.items.splice(index, 1)[0];
  }
  getAllItems(): T[] { return [...this.items]; }
  clear(): void { this.items.length = 0; }
}
