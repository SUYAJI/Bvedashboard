// A book of whole units that always comes to zero: whatever one account gains, another gave.
// SynergyFuel and HoloFuel are each kept in one.
export type Book = Readonly<Record<string, number>>;

/** Move units from one account to another. The book it returns is new, and nothing is made or lost. */
export function move(book: Book, from: string, to: string, units: number): Book {
  if (units === 0 || from === to) return book;
  return { ...book, [from]: (book[from] ?? 0) - units, [to]: (book[to] ?? 0) + units };
}

export const balanceOf = (book: Book, account: string) => book[account] ?? 0;

/** What every account comes to. Anything but zero means fuel was made or lost. */
export const totalOf = (book: Book) => Object.values(book).reduce((sum, units) => sum + units, 0);
