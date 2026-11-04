/** Splits `text` around the first case-insensitive match of `query`: [{ text, match }]. */
export function highlight(text, query) {
  const needle = query.trim();
  const at = needle === '' ? -1 : text.toLowerCase().indexOf(needle.toLowerCase());
  if (at === -1) return [{ text, match: false }];
  const end = at + needle.length;
  return [
    { text: text.slice(0, at), match: false },
    { text: text.slice(at, end), match: true },
    { text: text.slice(end), match: false },
  ].filter((part) => part.text !== '');
}
