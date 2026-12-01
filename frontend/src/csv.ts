export function csvText(value: string): string {
  // Keep archive labels as text when a spreadsheet opens the CSV.
  const label = /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
  return `"${label.replaceAll('"', '""')}"`;
}

export function csvDataUrl(csv: string): string {
  return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
}
