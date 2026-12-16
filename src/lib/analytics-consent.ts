export const analyticsConsentCookie = "tomato_analytics";
export const analyticsMeasurementId = "G-YDZ0RQNZ2M";

export type AnalyticsConsent = "accepted" | "rejected";

export function readAnalyticsConsent(cookies: string): AnalyticsConsent | null {
  const value = cookies
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${analyticsConsentCookie}=`))
    ?.slice(analyticsConsentCookie.length + 1);

  return value === "accepted" || value === "rejected" ? value : null;
}
