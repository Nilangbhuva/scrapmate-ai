import Groq from "groq-sdk";
import { extractionSchema, type ChatRequest } from "@/lib/chat-schema";

const client = new Groq({ apiKey: process.env.GROQ_API_KEY });
const extractionJsonSchema = {
  type: "object",
  properties: {
    intent: { type: "string", enum: ["price", "identify", "selling_guidance", "general"] },
    language: { type: "string", enum: ["en", "hi", "hinglish"] },
    materials: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          quantity: { anyOf: [{ type: "number" }, { type: "null" }] },
          unit: { type: "string", enum: ["kg", "tonne", "unknown"] },
          condition: { anyOf: [{ type: "string" }, { type: "null" }] },
        },
        required: ["name", "quantity", "unit", "condition"],
        additionalProperties: false,
      },
    },
  },
  required: ["intent", "language", "materials"],
  additionalProperties: false,
} as const;

export async function extractConversation(messages: ChatRequest["messages"]) {
  const response = await client.chat.completions.create({
    model: process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
    temperature: 0,
    max_completion_tokens: 500,
    response_format: {
      type: "json_schema",
      json_schema: { name: "scrapmate_intent", strict: true, schema: extractionJsonSchema },
    },
    messages: [
      {
        role: "system",
        content: [
          "Extract the user's intent and scrap details from this conversation. Do not answer the user.",
          "Use the current conversation context to resolve short replies like 'dry and baled'.",
          "Never create or guess a price. Return only the requested structured fields.",
          "For Hindi or Hinglish messages, choose hi or hinglish respectively.",
          "Include each separately mentioned material, up to five. Set unknown quantity to null and unknown unit to unknown.",
          "Only report condition details that the user stated; otherwise use null.",
        ].join(" "),
      },
      ...messages.slice(-12),
    ],
  });
  const content = response.choices[0]?.message.content;
  if (!content) throw new Error("Groq returned an empty extraction.");
  return extractionSchema.parse(JSON.parse(content));
}
