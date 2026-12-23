import { NextResponse } from "next/server";
import { isValidLocale, LOCALE_COOKIE } from "@/i18n/config";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { locale?: string };
    if (!isValidLocale(body.locale)) {
      return NextResponse.json({ error: "Invalid locale" }, { status: 400 });
    }

    const response = NextResponse.json({ ok: true, locale: body.locale });
    response.cookies.set(LOCALE_COOKIE, body.locale, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return response;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
