import { NextResponse } from "next/server";
import { chatRequestSchema } from "@/lib/chat-schema";
import { answerGeneralQuestion, extractConversation, isGeneralInformationQuestion } from "@/lib/groq";
import { findMaterial } from "@/lib/material-matching";
import { prisma } from "@/lib/prisma";

const texts = {
  en: {
    ask: (name: string) => `I found ${name}. What is its grade or condition? For example, is it clean and sorted, or mixed/contaminated?`,
    noMaterial: (name: string) => `I couldn't find a matching material for “${name}” in the sample dataset, so I can't provide a price for it.`,
    noPrice: (name: string) => `I found ${name}, but this dataset has no usable price for it. I won't make one up.`,
    price: (name: string, trade: string | null, condition: string, low: string, high: string, quantity: number | null, unit: string, quantityUnit: string, totalLow?: string, totalHigh?: string, note?: string) => [
      `**${name}${trade ? ` — ${trade}` : ""}**`, condition,
      `Indicative sample price: ₹${low}–₹${high}/${unit}.`,
      quantity === null ? "Tell me the quantity for an estimated total." : `Quantity: ${quantity} ${quantityUnit === "tonne" ? (quantity === 1 ? "tonne" : "tonnes") : "kg"}. Estimated total: ₹${totalLow}–₹${totalHigh}.`,
      note,
      "Indicative sample prices for this assignment. Actual buyer offers vary by grade, location, quantity, and pickup.",
    ].filter(Boolean).join("\n\n"),
    selling: "To list scrap on a B2B marketplace: identify the material and grade, take clear photos, weigh and state the quantity, describe its condition, add the pickup location, and agree on pickup arrangements with the buyer.",
    hello: "Tell me what scrap you have and I can help identify it, check the sample dataset, or explain how to list it for sale.",
  },
  hi: {
    ask: (name: string) => `${name} मिला। इसकी ग्रेड या स्थिति क्या है? क्या यह साफ़ और अलग किया हुआ है, या इसमें दूसरी चीज़ें मिली हुई हैं?`,
    noMaterial: (name: string) => `“${name}” sample dataset में नहीं मिला, इसलिए मैं इसकी कीमत नहीं बता सकता।`,
    noPrice: (name: string) => `${name} मिल गया, लेकिन dataset में इसकी कीमत नहीं है। मैं कीमत का अनुमान बनाकर नहीं दूँगा।`,
    price: (name: string, trade: string | null, condition: string, low: string, high: string, quantity: number | null, unit: string, quantityUnit: string, totalLow?: string, totalHigh?: string, note?: string) => [
      `**${name}${trade ? ` — ${trade}` : ""}**`, condition,
      `Indicative sample price: ₹${low}–₹${high}/${unit}.`,
      quantity === null ? "कुल अनुमान के लिए मात्रा बताएं।" : `मात्रा: ${quantity} ${quantityUnit === "tonne" ? "tonne" : "kg"}. अनुमानित कुल: ₹${totalLow}–₹${totalHigh}.`,
      note,
      "ये इस assignment के लिए सांकेतिक sample prices हैं। असली offer ग्रेड, जगह, मात्रा और pickup पर निर्भर करता है।",
    ].filter(Boolean).join("\n\n"),
    selling: "B2B marketplace पर scrap list करने के लिए: material और grade पहचानें, साफ़ photos लें, वजन और मात्रा लिखें, condition बताएं, pickup location दें, और buyer के साथ pickup तय करें।",
    hello: "बताएं आपके पास कौन सा scrap है। मैं उसकी पहचान, sample dataset में कीमत, या उसे बेचने की प्रक्रिया समझा सकता हूँ।",
  },
  hinglish: {
    ask: (name: string) => `${name} mila. Iski grade ya condition kya hai? Kya yeh clean aur sorted hai, ya mixed/contaminated?`,
    noMaterial: (name: string) => `“${name}” sample dataset mein nahi mila, isliye main iska price nahi de sakta.`,
    noPrice: (name: string) => `${name} mila, lekin dataset mein iska price nahi hai. Main price bana kar nahi bataunga.`,
    price: (name: string, trade: string | null, condition: string, low: string, high: string, quantity: number | null, unit: string, quantityUnit: string, totalLow?: string, totalHigh?: string, note?: string) => [
      `**${name}${trade ? ` — ${trade}` : ""}**`, condition,
      `Indicative sample price: ₹${low}–₹${high}/${unit}.`,
      quantity === null ? "Estimated total ke liye quantity bata dein." : `Quantity: ${quantity} ${quantityUnit === "tonne" ? (quantity === 1 ? "tonne" : "tonnes") : "kg"}. Estimated total: ₹${totalLow}–₹${totalHigh}.`,
      note,
      "Ye assignment ke indicative sample prices hain. Actual offer grade, location, quantity aur pickup ke hisaab se badal sakta hai.",
    ].filter(Boolean).join("\n\n"),
    selling: "B2B marketplace par list karne ke liye: material aur grade identify karein, clear photos lein, quantity/weight likhein, condition batayein, pickup location dein, aur buyer ke saath pickup arrange karein.",
    hello: "Batayein aapke paas kaunsa scrap hai. Main identify karne, sample dataset mein price check karne, ya selling process samjhane mein help karunga.",
  },
} as const;

const money = (value: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Send a non-empty user message and up to 15 earlier turns." }, { status: 400 });

  try {
    const extraction = await extractConversation(parsed.data.messages);
    const copy = texts[extraction.language];
    if (extraction.intent === "selling_guidance") return NextResponse.json({ message: copy.selling, intent: extraction.intent, estimates: [] });
    const latestMessage = parsed.data.messages.at(-1)?.content ?? "";
    if (isGeneralInformationQuestion(latestMessage) || extraction.intent === "general" || extraction.intent === "identify") {
      const message = await answerGeneralQuestion(parsed.data.messages, extraction.language);
      return NextResponse.json({ message, intent: "general", estimates: [] });
    }
    if (extraction.materials.length === 0) return NextResponse.json({ message: copy.hello, intent: extraction.intent, estimates: [] });

    const records = await prisma.material.findMany();
    const estimates = extraction.materials.map((requested) => {
      const material = findMaterial(records, requested.name);
      if (!material) return { requested: requested.name, status: "not_found" as const, message: copy.noMaterial(requested.name) };
      if (material.minPrice === null || material.maxPrice === null || material.pricingStatus === "review_required") {
        return { requested: requested.name, status: "price_unavailable" as const, message: copy.noPrice(material.name) };
      }
      const needsCondition = /not specified|confirm|grade varies|form varies/i.test(material.condition);
      if (needsCondition && !requested.condition) {
        return { requested: requested.name, materialId: material.id.toString(), status: "needs_condition" as const, message: copy.ask(material.name) };
      }
      if (requested.quantity !== null && requested.unit === "unknown") {
        return { requested: requested.name, materialId: material.id.toString(), status: "needs_unit" as const, message: "Please tell me whether that quantity is in kilograms or metric tonnes." };
      }

      const factor = requested.unit === "tonne" ? 1000 : 1;
      const unitPrice = material.unit === "tonne" ? 1 : 1;
      const low = Number(material.minPrice) * unitPrice;
      const high = Number(material.maxPrice) * unitPrice;
      const quantityKg = requested.quantity === null ? null : requested.quantity * factor;
      const totalLow = quantityKg === null ? undefined : low * quantityKg;
      const totalHigh = quantityKg === null ? undefined : high * quantityKg;
      const condition = requested.condition || material.condition;
      const note = material.pricingNotes;
      return {
        requested: requested.name,
        materialId: material.id.toString(),
        status: "priced" as const,
        name: material.name,
        tradeName: material.tradeName,
        category: material.category,
        condition,
        minPrice: low,
        maxPrice: high,
        quantity: requested.quantity,
        quantityUnit: requested.unit,
        totalMin: totalLow,
        totalMax: totalHigh,
        currency: material.currency.trim(),
        sourceUrl: material.sourceUrl,
        sourceDate: material.sourceDate.toISOString().slice(0, 10),
        pricingStatus: material.pricingStatus,
        message: copy.price(material.name, material.tradeName, condition, money(low), money(high), requested.quantity, material.unit, requested.unit, totalLow === undefined ? undefined : money(totalLow), totalHigh === undefined ? undefined : money(totalHigh), note),
      };
    });

    return NextResponse.json({
      intent: extraction.intent,
      language: extraction.language,
      estimates,
      message: estimates.map((item) => item.message).join("\n\n---\n\n"),
    });
  } catch {
    return NextResponse.json({ error: "The assistant could not complete that request. Please try again." }, { status: 502 });
  }
}
