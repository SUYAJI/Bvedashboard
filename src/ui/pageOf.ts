// Where somebody's own page is. People and places have one. Organizations do not.
export const pageOf = (id: string): string | null =>
  id.startsWith('p-') ? `/people/${id}` : id.startsWith('pj-') ? `/projects/${id}` : null;
