/** Reads the text of a file the visitor picked (browser only), with the same reader the TomatoAI chat uses. */
export async function readDocumentText(file: File): Promise<string> {
  const { processFile } = await import('@/lib/ai-context/file-processing');
  const result = await processFile(file);
  if (result.kind === 'image') throw new Error(`${file.name}: pictures can't be read here. Upload a PDF, Word or text file.`);
  if (result.scanned) throw new Error(`${file.name}: this PDF is a scan, so it has no text to read. Use a PDF with selectable text, or paste the text instead.`);
  const text = result.text.replace(/^--- Page \d+ ---\n?/gm, '').trim();
  if (text.length < 10) throw new Error(`${file.name}: no readable text was found.`);
  return text;
}
