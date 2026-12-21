import { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  History,
  FileText,
  Braces,
  ArrowRight,
  Download,
  Upload,
  ScanText,
  ShieldCheck,
  LoaderCircle,
  Layers,
  Trash2,
  X,
} from "lucide-react";
import { report, type Report } from "./schema";
import "./style.css";

type Item = { name: string; data: Report };
function saved(): Item[] {
  try {
    return JSON.parse(localStorage.getItem("reports") || "[]").map(
      (i: Item) => ({ name: String(i.name), data: report.parse(i.data) }),
    );
  } catch {
    return [];
  }
}
function Results({ item }: { item: Item }) {
  const [raw, toggle] = useState(false);
  const { data, name } = item;
  const json = JSON.stringify(data, null, 2);
  return (
    <section className="card results">
      <small>
        {name} · {data.language} · {data.document_type}
      </small>
      <h2>{data.title || name}</h2>
      <div className="actions">
        <button onClick={() => toggle(!raw)}>
          <Braces />
          {raw ? "Show report" : "JSON preview"}
        </button>
        <a
          className="primary"
          download={name.replace(/\.pdf$/i, "") + ".json"}
          href={
            "data:application/json;charset=utf-8," + encodeURIComponent(json)
          }
        >
          <Download />
          Download JSON
        </a>
      </div>
      {raw ? (
        <pre>{json}</pre>
      ) : (
        <>
          <h3>Summary</h3>
          <p>{data.summary}</p>
          <h3>Key points</h3>
          <ul>
            {data.key_points.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
          <h3>Details</h3>
          {data.facts.map((f, i) => (
            <div className="fact" key={i}>
              <strong>{f.label}</strong>
              <span>{f.value}</span>
              <small>p. {f.page}</small>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
function App() {
  const input = useRef<HTMLInputElement>(null);
  const last = useRef<File | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [history, save] = useState(saved);
  const [item, show] = useState<Item>();
  const [busy, status] = useState("");
  const [error, fail] = useState("");
  const [drag, hover] = useState(false);
  function remember(items: Item[]) {
    save(items);
    try {
      localStorage.setItem("reports", JSON.stringify(items));
    } catch {
      fail("Browser storage unavailable. History is session only.");
    }
  }
  async function start(file: File) {
    if (busy) return;
    last.current = file;
    fail("");
    status("Checking PDF…");
    try {
      const { extract } = await import("./pdf");
      const pages = await extract(file, status);
      status("Analyzing document…");
      const response = await fetch(
        (import.meta.env.VITE_API_URL || "") + "/api/analyze",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pages }),
          signal: AbortSignal.timeout(35000),
        },
      );
      if (response.status === 429)
        throw Error("Too many requests. Retry in a minute.");
      const body = await response.json().catch(() => null);
      if (!response.ok)
        throw Error(body?.error || "The analysis server is unavailable.");
      const parsed = report.safeParse(body);
      if (!parsed.success) throw Error("Incomplete analysis. Please retry.");
      const next = { name: file.name, data: parsed.data };
      show(next);
      remember([next, ...history].slice(0, 5));
      last.current = null;
    } catch (e) {
      fail(e instanceof Error ? e.message : "Unable to analyze this document.");
    } finally {
      status("");
    }
  }
  return (
    <>
      <header>
        <div className="brand">
          <i>
            <Layers />
          </i>
          PDF Insight
        </div>
        <button disabled={!!busy} onClick={() => dialog.current?.showModal()}>
          <History />
          History
        </button>
      </header>
      <main>
        {item ? (
          <>
            <button
              onClick={() => {
                show(undefined);
                fail("");
              }}
            >
              + New analysis
            </button>
            <Results key={item.name + history.indexOf(item)} item={item} />
          </>
        ) : (
          <>
            <h1>
              Turn PDFs into <em>insights.</em>
            </h1>
            <p>Get a concise summary and structured JSON from your document.</p>
            <section className="card">
              <div
                className={"drop " + (drag ? "active" : "")}
                onDragOver={(e) => {
                  e.preventDefault();
                  hover(true);
                }}
                onDragLeave={() => hover(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  hover(false);
                  if (e.dataTransfer.files[0]) start(e.dataTransfer.files[0]);
                }}
              >
                {busy ? (
                  <div role="status">
                    <LoaderCircle className="spin" />
                    <h2>{busy}</h2>
                    {last.current?.name}
                  </div>
                ) : (
                  <>
                    <div className="paper" aria-hidden>
                      <FileText />
                      <b>PDF</b>
                    </div>
                    <h2>
                      {drag ? "Release to analyze" : "Drop your PDF here"}
                    </h2>
                    <small>PDF files only · Up to 10 MB</small>
                    <button
                      className="primary"
                      onClick={() => input.current?.click()}
                    >
                      <Upload />
                      Choose PDF
                    </button>
                    <input
                      hidden
                      type="file"
                      ref={input}
                      accept=".pdf,application/pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) start(file);
                        e.target.value = "";
                      }}
                    />
                  </>
                )}
              </div>
              <div className="steps">
                <span>
                  <FileText />
                  Upload PDF
                </span>
                <ArrowRight />
                <span>
                  <ScanText />
                  AI summary
                </span>
                <ArrowRight />
                <span>
                  <Braces />
                  Export JSON
                </span>
              </div>
            </section>
            <div className="privacy">
              <ShieldCheck />
              Text and scanned pages are sent to Claude. Recent results stay in
              this browser.
            </div>
          </>
        )}
        {error && (
          <div role="alert">
            {error}{" "}
            {last.current && (
              <button onClick={() => start(last.current!)}>Retry</button>
            )}
          </div>
        )}
      </main>
      <dialog ref={dialog}>
        <div className="actions">
          <h2>Recent analyses</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        {history.length ? (
          <>
            {" "}
            {history.map((h, i) => (
              <button
                className="row"
                key={i}
                onClick={() => {
                  show(h);
                  fail("");
                  dialog.current?.close();
                }}
              >
                <FileText />
                {h.name}
              </button>
            ))}
            <button onClick={() => remember([])}>
              <Trash2 />
              Clear history
            </button>
          </>
        ) : (
          <p>No saved analyses yet.</p>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
