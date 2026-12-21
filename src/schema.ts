import { z } from "zod";
// PDF Insight v1. Keep source page numbers one-based.
export const report = z
  .strictObject({
    title: z.string(),
    language: z
      .string()
      .regex(/^[a-z]{2,3}$/)
      .describe("ISO language code, und if unknown"),
    document_type: z.string().min(1).describe("English category or unknown"),
    summary: z
      .string()
      .min(1)
      .describe(
        "One paragraph of 3 to 5 complete sentences in the document language",
      ),
    key_points: z.array(z.string().min(1)),
    facts: z.array(
      z.strictObject({
        label: z.string().min(1),
        value: z
          .string()
          .min(1)
          .describe(
            "Complete source value including units, currency and applicable dates",
          ),
        page: z.number().int().positive(),
      }),
    ),
  })
  .meta({ title: "PDF Insight v1" });
export type Report = z.infer<typeof report>;
