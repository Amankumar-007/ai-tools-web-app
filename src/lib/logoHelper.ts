export function getBestLogoUrl(website: string, customLogo?: string): string {
  if (customLogo && customLogo.trim().length > 0) {
    return customLogo;
  }

  try {
    const hostname = new URL(website.startsWith('http') ? website : `https://${website}`).hostname;
    const cleanHostname = hostname.replace('www.', '');
    // Use Google S2 favicons — reliable, always returns something
    return `https://www.google.com/s2/favicons?domain=${cleanHostname}&sz=128`;
  } catch {
    return `https://www.google.com/s2/favicons?domain=example.com&sz=128`;
  }
}

export function getDomainFromUrl(url: string): string {
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    return parsed.hostname.replace('www.', '');
  } catch {
    return url;
  }
}

// Written by scripts/fetch-logos.mjs (npm run logos): which directory tools have a logo saved in public/logos.
import toolLogos from '@/data/tool-logos.json';

const HAVE_LOGO = new Set<string>(toolLogos.have);
const NO_LOGO = new Set<string>(toolLogos.none);

/** Address of a tool's self-hosted logo, or null when none was saved for it. */
export function localLogoPath(slug?: string): string | null {
  return slug && HAVE_LOGO.has(slug) ? `/logos/${slug}.webp` : null;
}

/**
 * Logo sources tried in order when an image cannot load; an empty list means "show the letter".
 * The saved copy comes first, so almost every logo is one small request to this site. Third-party
 * services are only a fallback: they cost a request to another domain and some no longer exist.
 */
export function getLogoFallbackChain(website: string, storedLogo?: string, slug?: string): string[] {
  const custom = storedLogo?.trim();
  const customLogo = custom && !custom.includes('google.com/s2/favicons') ? custom : null;
  const local = localLogoPath(slug);
  // No source had an icon for this tool when logos were fetched: draw the letter at once.
  if (!local && slug && NO_LOGO.has(slug)) return customLogo ? [customLogo] : [];
  let googleFavicon: string | null = null;
  try {
    const hostname = new URL(website.startsWith('http') ? website : `https://${website}`).hostname.replace(/^www\./, '');
    googleFavicon = `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`;
  } catch {
    // not a usable address: no favicon to try
  }
  return [...new Set([local, customLogo, googleFavicon].filter((src): src is string => Boolean(src)))];
}
