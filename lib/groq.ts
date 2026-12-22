import Groq from "groq-sdk";
import { extractionSchema, type ChatRequest } from "@/lib/chat-schema";
export { isGeneralInformationQuestion } from "@/lib/chat-intent";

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
          confidence: { type: "string", enum: ["low", "medium", "high"] },
        },
        required: ["name", "quantity", "unit", "condition", "confidence"],
        additionalProperties: false,
      },
    },
  },
  required: ["intent", "language", "materials"],
  additionalProperties: false,
} as const;

export async function extractConversation(messages: ChatRequest["messages"], imageDataUrl?: string) {
  const recentMessages = messages.slice(-12);
  const requestMessages = recentMessages.map((message, index) => {
    if (!imageDataUrl || index !== recentMessages.length - 1 || message.role !== "user") return message;
    return {
      role: message.role,
      content: [
        { type: "text" as const, text: message.content },
        { type: "image_url" as const, image_url: { url: imageDataUrl } },
      ],
    };
  });
  const response = await client.chat.completions.create({
    model: imageDataUrl
      ? process.env.GROQ_VISION_MODEL || "qwen/qwen3.8-27b"
      : process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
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
          "Intent rules: choose price when the user asks what scrap is worth, how much money they can get, any price or rate, or gives quantity while discussing value.",
          "Choose selling_guidance only when they ask how to list, sell, take photos, arrange pickup, or use a marketplace without asking for a price.",
          "Choose general for educational questions asking for examples, types, categories, meanings, or explanations. Examples: 'scrap ke examples do' and 'scrap kis type ke hote hain?' => general.",
          "The word 'scrap' alone is a broad category, not a named material. Never extract it as a catalogue material. Extract concrete names such as cardboard, PET bottles, copper wire, or iron scrap.",
          "Examples: 'I have 100 kg of cardboard. How much can I get?' => price. 'Mere paas 50 kilo loha hai, kitna milega?' => price.",
          "Example: 'How do I list scrap on a B2B marketplace?' => selling_guidance. 'What is this material called?' => identify.",
          "Classify the newest user turn by its own request. Use prior turns only to resolve short follow-up details, not to keep repeating an earlier intent when the user changes the subject.",
          "Use the current conversation context to resolve short replies like 'dry and baled'.",
          "Never create or guess a price. Return only the requested structured fields.",
          "For Hindi or Hinglish messages, choose hi or hinglish respectively.",
          "Include each separately mentioned material, up to five. Set unknown quantity to null and unknown unit to unknown.",
          "Only report condition details that the user stated; otherwise use null. Never treat a visual impression as a confirmed grade or condition.",
          "Set confidence to high when the user clearly names a material. If an image is included, identify only a material clearly supported by visible evidence; use medium for a plausible match that needs confirmation and low when the image is ambiguous or unrelated.",
          "Never infer exact alloy, resin code, purity, or grade from appearance alone. If the image is unclear, return no material rather than guessing.",
        ].join(" "),
      },
      ...requestMessages,
    ],
  });
  const content = response.choices[0]?.message.content;
  if (!content) throw new Error("Groq returned an empty extraction.");
  return extractionSchema.parse(JSON.parse(content));
}

export async function answerGeneralQuestion(messages: ChatRequest["messages"], language: "en" | "hi" | "hinglish") {
  const response = await client.chat.completions.create({
    model: process.env.GROQ_MODEL || "qwen/qwen3.8-27b",
    temperature: 0.2,
    max_completion_tokens: 350,
    messages: [
      {
        role: "system",
        content: [
          "You are ScrapMate, a clear and friendly guide to scrap and recycling.",
          `Reply in ${language === "hi" ? "natural Hindi written in Devanagari" : language === "hinglish" ? "natural Hinglish written in Roman script" : "plain English"}.`,
          "Answer the latest question directly. Use earlier turns only when they help interpret the latest question.",
          "Explain broad questions about scrap normally. 'Scrap' is an umbrella term, not a specific material; examples include paper/cardboard, plastic, metals, e-waste, and glass.",
          "For a question asking for examples or types, format the answer as a short heading followed by 4–6 useful bullets. Give concrete examples in each category.",
          "Keep the answer under 120 words. Use short sentences and simple markdown. Avoid generic filler and do not repeat the question.",
          "Never invent or estimate a price, buyer offer, source, or dataset coverage. Mention sample pricing only if the user asks about a price.",
        ].join(" "),
      },
      ...messages.slice(-8),
    ],
  });
  const answer = response.choices[0]?.message.content?.trim();
  if (!answer) throw new Error("Groq returned an empty general answer.");
  return answer;
}
