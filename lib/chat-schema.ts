import { z } from "zod";

export const chatRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(2000),
  })).min(1).max(16),
}).superRefine((value, ctx) => {
  if (value.messages.at(-1)?.role !== "user") {
    ctx.addIssue({ code: "custom", message: "The last message must be from the user." });
  }
});

export const extractionSchema = z.object({
  intent: z.enum(["price", "identify", "selling_guidance", "general"]),
  language: z.enum(["en", "hi", "hinglish"]),
  materials: z.array(z.object({
    name: z.string().trim().min(1).max(100),
    quantity: z.number().positive().nullable(),
    unit: z.enum(["kg", "tonne", "unknown"]),
    condition: z.string().trim().max(240).nullable(),
  })).max(5),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type Extraction = z.infer<typeof extractionSchema>;
