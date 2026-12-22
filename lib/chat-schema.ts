import { z } from "zod";
import { MAX_CHAT_IMAGE_DATA_URL_LENGTH } from "./chat-image-constraints.ts";

export const chatImageDataUrlSchema = z.string()
  .max(MAX_CHAT_IMAGE_DATA_URL_LENGTH, "That photo is too large after compression. Choose a smaller photo.")
  .regex(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/i, "Attach a JPEG, PNG, or WebP photo.");

export const chatRequestSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(2000),
  })).min(1).max(16),
  imageDataUrl: chatImageDataUrlSchema.optional(),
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
    confidence: z.enum(["low", "medium", "high"]),
  })).max(5),
});

export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type Extraction = z.infer<typeof extractionSchema>;
