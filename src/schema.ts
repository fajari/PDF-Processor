import { z } from "zod";
// Provisional until GreyWolf supplies section 04
export const report = z.strictObject({
  title: z.string(),
  language: z.string(),
  document_type: z.string(),
  summary: z
    .string()
    .describe(
      "One paragraph of 3 to 5 complete sentences in the document language",
    ),
  key_points: z.array(z.string()),
  facts: z.array(
    z.strictObject({
      label: z.string(),
      value: z.string(),
      page: z.number().int(),
    }),
  ),
});
export type Report = z.infer<typeof report>;
