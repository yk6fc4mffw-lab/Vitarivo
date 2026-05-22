import { NextResponse } from "next/server";
import OpenAI from "openai";
import { requireUser } from "@/lib/api";
import { prisma } from "@/lib/prisma";

const fallback = {
  foods: [
    { name: "chicken breast", category: "Meat & Poultry", quantity: 180, unit: "g", calories: 297, protein: 55.8, carbs: 0, fat: 6.5, fiber: 0, sugar: 0, sodium: 133, confidence: 0.58 },
    { name: "white rice cooked", category: "Rice, Bread & Grains", quantity: 150, unit: "g", calories: 195, protein: 3.6, carbs: 42.3, fat: 0.4, fiber: 0.6, sugar: 0.1, sodium: 2, confidence: 0.54 },
    { name: "broccoli", category: "Vegetables", quantity: 90, unit: "g", calories: 31, protein: 2.5, carbs: 6, fat: 0.3, fiber: 2.3, sugar: 1.5, sodium: 30, confidence: 0.48 }
  ],
  totalCalories: 523,
  totalProtein: 61.9,
  totalCarbs: 48.3,
  totalFat: 7.2,
  totalFiber: 2.9,
  totalSugar: 1.6,
  totalSodium: 165,
  confidence: 0.53,
  notes: "Demo estimate because OPENAI_API_KEY is not configured. Confirm the foods and portions before saving.",
  setupRequired: true
};

export async function POST(request: Request) {
  const { userId, response } = await requireUser();
  if (response) return response;
  const form = await request.formData();
  const file = form.get("image") as File | null;
  if (!file) return NextResponse.json({ error: "Image is required" }, { status: 400 });

  let result: unknown = fallback;
  if (process.env.OPENAI_API_KEY) {
    const bytes = Buffer.from(await file.arrayBuffer());
    const dataUrl = `data:${file.type || "image/jpeg"};base64,${bytes.toString("base64")}`;
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [{
        role: "user",
        content: [
          { type: "text", text: "Analyze the image as a meal photo. Identify each visible food. Estimate portion size and nutrition: calories, protein, carbs, fat, fiber, sugar, sodium. Return strict JSON only with foods, totalCalories, totalProtein, totalCarbs, totalFat, totalFiber, totalSugar, totalSodium, confidence, notes, setupRequired false. Mention uncertainty and ask user to confirm in notes." },
          { type: "image_url", image_url: { url: dataUrl } }
        ]
      }]
    });
    result = JSON.parse(completion.choices[0]?.message?.content || "{}");
  }

  await prisma.mealPhotoScan.create({
    data: { userId: userId!, imageUrl: file.name, estimatedFoods: JSON.stringify(result), confirmed: false }
  });
  return NextResponse.json(result);
}
