import * as pdf from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
pdf.GlobalWorkerOptions.workerSrc = worker;
export type Page = { text: string; image?: string };
export async function extract(file: File, status: (s: string) => void) {
  if (file.size > 10_000_000) throw Error("Choose a PDF under 10 MB.");
  if (
    !/\.pdf$/i.test(file.name) ||
    !file.size ||
    !(await file.slice(0, 1024).text()).includes("%PDF-")
  )
    throw Error("Choose a valid PDF file.");
  const task = pdf.getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    const pages: Page[] = [];
    let scans = 0,
      total = 0;
    for (let i = 1; i <= doc.numPages; i++) {
      status("Reading page " + i + " of " + doc.numPages + "…");
      const page = await doc.getPage(i);
      const text = (await page.getTextContent()).items
        .map((x) => ("str" in x ? x.str + (x.hasEOL ? "\n" : "") : ""))
        .join(" ")
        .trim();
      total += text.length;
      if (total > 180000 || i > 150)
        throw Error("Please split this document into smaller PDFs.");
      const entry: Page = { text };
      if (!text) {
        if (++scans > 8)
          throw Error("Please split scans into groups of up to 8 pages.");
        const canvas = document.createElement("canvas");
        const box = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({
          scale: 1500 / Math.max(box.width, box.height),
        });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, viewport }).promise;
        entry.image = canvas.toDataURL("image/jpeg", 0.84).split(",")[1];
        canvas.width = 0;
      }
      pages.push(entry);
      page.cleanup();
    }
    return pages;
  } catch (e) {
    if (e instanceof Error && e.name === "PasswordException")
      throw Error("Unlock this PDF before uploading.");
    if (e instanceof pdf.InvalidPDFException)
      throw Error("This PDF is damaged or unreadable.");
    throw e;
  } finally {
    await task.destroy();
  }
}
