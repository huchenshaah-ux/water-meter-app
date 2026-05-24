import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mediaType = "image/jpeg" } = body;

    if (!imageBase64) {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: mediaType as "image/jpeg" | "image/png" | "image/webp",
                data: imageBase64,
              },
            },
            {
              type: "text",
              text: `You are a water meter reading expert. Analyze this image of a water meter and extract the numeric reading.

Instructions:
- Look for the odometer-style number display or LCD/digital display
- Extract ALL digits shown including leading zeros
- Include the decimal point if visible (some meters show m³ with decimal)
- Ignore any red-colored digits (those represent fractions not billed)
- Be precise — meter readings are used for billing

Respond ONLY with a valid JSON object, no markdown, no explanation:
{
  "reading": "NNNNN.N",
  "confidence": "high|medium|low",
  "meterType": "analog|digital|drum",
  "notes": "brief description of what you see"
}

If you cannot read the meter clearly, set confidence to "low" and make your best estimate.`,
            },
          ],
        },
      ],
    });

    const text = message.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("");

    const clean = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("Analyze error:", err);
    return NextResponse.json(
      { error: "Failed to analyze image", reading: null, confidence: "low", notes: "Analysis failed" },
      { status: 500 }
    );
  }
}
