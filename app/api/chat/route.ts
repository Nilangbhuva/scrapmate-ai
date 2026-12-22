import { NextResponse } from "next/server";
import { chatRequestSchema } from "@/lib/chat-schema";
import { answerGeneralQuestion, extractConversation, isGeneralInformationQuestion } from "@/lib/groq";
import { findMaterial } from "@/lib/material-matching";
import { prisma } from "@/lib/prisma";
import { calculateSampleTotal } from "@/lib/chat-pricing";
import { formatMaterialPrice, materialPriceLabel } from "@/lib/material-display";
import { photoMatchDisposition } from "@/lib/chat-photo";
import { MAX_CHAT_REQUEST_BYTES } from "@/lib/chat-image-constraints";

const texts = {
  en: {
    ask: (name: string) => `I found ${name}. What is its grade or condition? For example, is it clean and sorted, or mixed/contaminated?`,
    noMaterial: (name: string) => `I couldn't find a matching material for “${name}” in the sample dataset, so I can't provide a price for it.`,
    noPrice: (name: string) => `I found ${name}, but this dataset has no usable price for it. I won't make one up.`,
    price: (name: string, trade: string | null, condition: string, priceLine: string, quantity: number | null, quantityUnit: string, total: string | undefined, note?: string) => [
      `**${name}${trade ? ` — ${trade}` : ""}**`, condition,
      priceLine,
      quantity === null ? "Tell me the quantity for an estimated total." : `Quantity: ${quantity} ${quantityUnit === "tonne" ? (quantity === 1 ? "tonne" : "tonnes") : "kg"}. Estimated total: ${total}.`,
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
    price: (name: string, trade: string | null, condition: string, priceLine: string, quantity: number | null, quantityUnit: string, total: string | undefined, note?: string) => [
      `**${name}${trade ? ` — ${trade}` : ""}**`, condition,
      priceLine,
      quantity === null ? "कुल अनुमान के लिए मात्रा बताएं।" : `मात्रा: ${quantity} ${quantityUnit === "tonne" ? "tonne" : "kg"}. अनुमानित कुल: ${total}.`,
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
    price: (name: string, trade: string | null, condition: string, priceLine: string, quantity: number | null, quantityUnit: string, total: string | undefined, note?: string) => [
      `**${name}${trade ? ` — ${trade}` : ""}**`, condition,
      priceLine,
      quantity === null ? "Estimated total ke liye quantity bata dein." : `Quantity: ${quantity} ${quantityUnit === "tonne" ? (quantity === 1 ? "tonne" : "tonnes") : "kg"}. Estimated total: ${total}.`,
      note,
      "Ye assignment ke indicative sample prices hain. Actual offer grade, location, quantity aur pickup ke hisaab se badal sakta hai.",
    ].filter(Boolean).join("\n\n"),
    selling: "B2B marketplace par list karne ke liye: material aur grade identify karein, clear photos lein, quantity/weight likhein, condition batayein, pickup location dein, aur buyer ke saath pickup arrange karein.",
    hello: "Batayein aapke paas kaunsa scrap hai. Main identify karne, sample dataset mein price check karne, ya selling process samjhane mein help karunga.",
  },
} as const;

const photoTexts = {
  en: {
    unclear: "I can't confidently identify a recyclable material in this photo. Try a closer, well-lit photo of one item, or describe what you have.",
    confirm: (name: string) => `This might be **${name}**, but the photo isn't clear enough to confirm. Is that what you have? I won't use a guess for a price estimate.`,
    identified: (name: string) => `This looks like **${name}**. A photo can suggest the material, but it can't confirm the exact grade or composition. Tell me its condition or ask for an indicative sample estimate.`,
  },
  hi: {
    unclear: "मैं इस फ़ोटो से recyclable material की पक्की पहचान नहीं कर पा रहा हूँ। एक साफ़, पास से और अच्छी रोशनी वाली फ़ोटो भेजें, या material का वर्णन करें।",
    confirm: (name: string) => `यह **${name}** हो सकता है, लेकिन फ़ोटो साफ़ नहीं है। क्या material यही है? पुष्टि के बिना मैं price estimate नहीं दूँगा।`,
    identified: (name: string) => `यह **${name}** लग रहा है। फ़ोटो से material का अंदाज़ा मिल सकता है, लेकिन exact grade या composition की पुष्टि नहीं होती। इसकी condition बताएं या indicative sample estimate पूछें।`,
  },
  hinglish: {
    unclear: "Is photo se recyclable material pakke taur par identify nahi ho raha. Ek clear, close-up photo bhejein ya material describe karein.",
    confirm: (name: string) => `Yeh **${name}** ho sakta hai, lekin photo clear nahi hai. Kya material yahi hai? Confirmation ke bina main price estimate nahi dunga.`,
    identified: (name: string) => `Yeh **${name}** lag raha hai. Photo material ka idea de sakti hai, par exact grade ya composition confirm nahi karti. Condition batayein ya indicative sample estimate poochhein.`,
  },
} as const;

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_CHAT_REQUEST_BYTES) {
    return NextResponse.json({ error: "That photo is too large. Choose a smaller image and try again." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Send a non-empty user message and up to 15 earlier turns." }, { status: 400 });

  try {
    const extraction = await extractConversation(parsed.data.messages, parsed.data.imageDataUrl);
    const copy = texts[extraction.language];
    const photoMaterial = parsed.data.imageDataUrl ? extraction.materials[0] : undefined;
    const photoCopy = photoTexts[extraction.language];
    if (parsed.data.imageDataUrl && (!photoMaterial || photoMatchDisposition(photoMaterial.name, photoMaterial.confidence) === "uncertain")) {
      return NextResponse.json({ message: photoCopy.unclear, intent: "identify", estimates: [] });
    }
    if (photoMaterial && photoMatchDisposition(photoMaterial.name, photoMaterial.confidence) === "confirm") {
      return NextResponse.json({ message: photoCopy.confirm(photoMaterial.name), intent: "identify", estimates: [] });
    }
    if (extraction.intent === "selling_guidance") {
      const message = photoMaterial ? `${photoCopy.identified(photoMaterial.name)}\n\n${copy.selling}` : copy.selling;
      return NextResponse.json({ message, intent: extraction.intent, estimates: [] });
    }
    if (photoMaterial && extraction.intent !== "price") {
      return NextResponse.json({ message: photoCopy.identified(photoMaterial.name), intent: "identify", estimates: [] });
    }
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

      const low = Number(material.minPrice);
      const high = Number(material.maxPrice);
      const totals = calculateSampleTotal(low, high, requested.quantity, requested.unit);
      if (totals === null) {
        return { requested: requested.name, materialId: material.id.toString(), status: "needs_unit" as const, message: "Please tell me whether that quantity is in kilograms or metric tonnes." };
      }
      const { totalMin: totalLow, totalMax: totalHigh } = totals;
      const currency = material.currency.trim();
      const priceLine = `${materialPriceLabel(material.pricingStatus)}: ${formatMaterialPrice(low, high, currency, material.pricingStatus)} / ${material.unit}.`;
      const total = totalLow === undefined || totalHigh === undefined ? undefined : formatMaterialPrice(totalLow, totalHigh, currency, material.pricingStatus);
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
        unit: material.unit,
        quantity: requested.quantity,
        quantityUnit: requested.unit,
        totalMin: totalLow,
        totalMax: totalHigh,
        currency,
        sourceUrl: material.sourceUrl,
        sourceDate: material.sourceDate.toISOString().slice(0, 10),
        pricingStatus: material.pricingStatus,
        message: copy.price(material.name, material.tradeName, condition, priceLine, requested.quantity, requested.unit, total, note),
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
