export const DELIMITERS = [',', ';', '\t'] as const;
export type Delimiter = (typeof DELIMITERS)[number];

/** Gera CSV no padrão RFC 4180: aspas só quando necessário e linhas com CRLF. */
export function stringifyCsv(rows: readonly (readonly string[])[], delimiter: Delimiter): string {
  const escape = (value: string) =>
    value.includes(delimiter) || /["\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  return rows.map((row) => `${row.map(escape).join(delimiter)}\r\n`).join('');
}

export function parseCsv(text: string, delimiter: Delimiter): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i]!;
    if (quoted) {
      if (char !== '"') value += char;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && value === '') quoted = true;
    else if (char === delimiter) {
      row.push(value);
      value = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      rows.push([...row, value]);
      row = [];
      value = '';
    } else value += char;
  }
  if (value !== '' || row.length > 0) rows.push([...row, value]);
  return rows;
}

/** Escolhe o delimitador que separa mais colunas. */
export function detectDelimiter(text: string): Delimiter {
  const columns = (delimiter: Delimiter) =>
    Math.max(0, ...parseCsv(text, delimiter).map((row) => row.length));
  return DELIMITERS.reduce((best, candidate) =>
    columns(candidate) > columns(best) ? candidate : best,
  );
}
