import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isValidLocale, LOCALE_COOKIE } from "./config";

export default getRequestConfig(async () => {
  let locale = defaultLocale;
  try {
    const store = await cookies();
    const cookieLocale = store.get(LOCALE_COOKIE)?.value;
    if (isValidLocale(cookieLocale)) {
      locale = cookieLocale;
    }
  } catch {
    // Prerendered static routes fall back cleanly to defaultLocale
  }

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
