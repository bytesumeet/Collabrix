import { z } from "zod";

export const searchQuerySchema = z.object({
  q: z
    .string({ error: "Search query is required" })
    .trim()
    .min(1, "Search query cannot be empty")
    .max(100, "Search query must be at most 100 characters"),
});

export type SearchQueryInput = z.infer<typeof searchQuerySchema>;
