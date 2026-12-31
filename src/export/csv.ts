export const DELIMITERS = [',', ';'] as const;
export type Delimiter = (typeof DELIMITERS)[number];

/** Gera CSV no padrão RFC 4180: aspas só quando necessário e linhas com CRLF. */
export function stringifyCsv(rows: readonly (readonly string[])[], delimiter: Delimiter): string {
  const escape = (value: string) =>
    value.includes(delimiter) || /["\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
  return rows.map((row) => `${row.map(escape).join(delimiter)}\r\n`).join('');
}
