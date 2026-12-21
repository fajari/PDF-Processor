import { createWorker, OEM } from "tesseract.js";

export function joinAmounts(text: string) {
  return text.replace(
    /\b(\d{1,3})[ \t]*\r?\n[ \t]*(\d{3}(?:[ \u00a0]\d{3})*[,.]\d{2}\s*(?:[A-Z]{3}\b|zł|€|£|\$))/gu,
    "$1 $2",
  );
}
type Page = { text: string; image?: string };
export async function readScans(pages: Page[]) {
  if (!pages.some((p) => p.image)) return pages;
  const lang =
    pages.some((p) => /[ąćęłńóśźż]/i.test(p.text)) ||
    pages.every((p) => !p.text)
      ? "pol"
      : "eng";
  const worker = await createWorker(lang, OEM.LSTM_ONLY, {
    langPath: "node_modules/@tesseract.js-data/" + lang + "/4.0.0_best_int",
    cacheMethod: "none",
    errorHandler: () => {},
  });
  const result: Page[] = [];
  try {
    for (const page of pages) {
      if (!page.image) {
        result.push(page);
        continue;
      }
      const { data } = await worker.recognize(
        Buffer.from(page.image, "base64"),
      );
      const text = joinAmounts(data.text).trim();
      result.push({ text: page.text + "\n" + text, image: page.image });
    }
    return result;
  } finally {
    await worker.terminate();
  }
}

// Flag a missing thousands group only when the shorter value is absent.
export function checkAmounts(
  report: import("../src/schema").Report,
  pages: Page[],
) {
  for (const fact of report.facts) {
    const page = pages[fact.page - 1];
    if (!page?.image) continue;
    const amounts = (s: string) =>
      Array.from(
        s.matchAll(
          /\b(\d+(?:[ \u00a0]\d{3})*)(?:[,.]00)?\s*(PLN|EUR|USD|GBP)\b/gi,
        ),
        (m) => m[1].replace(/\s/g, "") + m[2].toUpperCase(),
      );
    const source = amounts(page.text);
    for (const amount of amounts(fact.value)) {
      if (!source.includes(amount) && source.some((n) => n.endsWith(amount)))
        throw Error("Truncated scan amount");
    }
  }
}
