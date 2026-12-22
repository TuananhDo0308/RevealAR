import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, isDatabaseConfigured } from "@/db";
import { scanEvents } from "@/db/schema";

const eventSchema = z.object({
  campaignId: z.string().min(1),
  targetId: z.string().optional(),
  eventType: z.enum(["session_start", "target_found", "card_tap", "cta_click"]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: true });
  }

  try {
    const body = await request.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid event" }, { status: 400 });
    }

    await db.insert(scanEvents).values({
      id: `evt_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
      campaignId: parsed.data.campaignId,
      targetId: parsed.data.targetId ?? null,
      eventType: parsed.data.eventType,
      metadata: parsed.data.metadata ?? null,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
