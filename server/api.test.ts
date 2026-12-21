import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "./api";
test("validates both sides of the AI boundary", async () => {
  const result = {
    title: "Test",
    summary: "One. Two. Three.",
    document_type: "contract",
    language: "en",
    key_points: [],
    facts: [{ label: "Fee", value: "100 PLN", page: 1 }],
  };
  const app = await build(async () => result);
  const post = (text: string) =>
    app.inject({
      method: "POST",
      url: "/api/analyze",
      payload: { pages: [{ text }] },
    });
  assert.equal((await post("")).statusCode, 400);
  assert.deepEqual((await post("Document")).json(), result);
  result.facts[0].page = 5;
  assert.equal((await post("Document")).statusCode, 502);
  await app.close();
});

import { readFileSync } from "node:fs";
import { z } from "zod";
import { report } from "../src/schema";
test("published schema and example match the application", () => {
  const read = (name: string) =>
    JSON.parse(readFileSync("docs/" + name, "utf8"));
  assert.deepEqual(read("report.schema.json"), z.toJSONSchema(report));
  report.parse(read("example.json"));
});

test("accepts Pages preflight and rejects unrelated origins", async () => {
  const app = await build();
  for (const origin of [
    "https://fajari.github.io",
    "https://unrelated.example",
  ]) {
    const res = await app.inject({
      method: "OPTIONS",
      url: "/api/analyze",
      headers: { origin, "access-control-request-method": "POST" },
    });
    assert.equal(
      res.headers["access-control-allow-origin"],
      origin === "https://fajari.github.io" ? origin : undefined,
    );
  }
  await app.close();
});

import { joinAmounts, checkAmounts } from "./ocr";
test("preserves split thousands and rejects truncated scan values", () => {
  const text = joinAmounts(
    "Fee 12\n300,00 PLN until March, then 13\r\n100,00 PLN",
  );
  assert.equal(text, "Fee 12 300,00 PLN until March, then 13 100,00 PLN");
  const example = report.parse(
    JSON.parse(readFileSync("docs/example.json", "utf8")),
  );
  example.facts = [{ page: 1, label: "Fee", value: "100,00 PLN" }];
  assert.throws(() => checkAmounts(example, [{ text, image: "scan" }]));
  example.facts[0].value = "13 100,00 PLN";
  checkAmounts(example, [{ text, image: "scan" }]);
  assert.equal(
    report.safeParse({ ...example, language: "Polish" }).success,
    false,
  );
});
