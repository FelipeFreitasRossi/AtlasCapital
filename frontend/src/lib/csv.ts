// frontend/src/lib/csv.ts
// Geração de CSV segura para Excel em pt-BR.

/**
 * Escapa uma célula:
 * - aspas, ";" e quebras de linha são envolvidos em aspas (antes um nome de
 *   empresa com ";" deslocava as colunas);
 * - valores que começam com = + - @ (ou tab/CR) recebem um apóstrofo, para o
 *   Excel não executá-los como fórmula ("CSV injection").
 */
export function escapeCsvCell(value: string | number): string {
  if (typeof value === "number") return Number.isFinite(value) ? String(value).replace(".", ",") : "";
  let text = value;
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[";\n\r]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function buildCsv(header: string[], rows: (string | number)[][]): string {
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(";")).join("\r\n");
}
