import 'server-only';

/**
 * Language models invent plausible links. Before a learning resource is shown, its link is opened; one that does not
 * exist is replaced by a search for the same title.
 *
 * Only well-known sites are contacted (never an address the model made up), which also keeps this from being used to
 * reach internal hosts. A link to any other site becomes a search.
 */

const KNOWN_SITES = [
  'youtube.com', 'youtu.be', 'github.com', 'freecodecamp.org', 'developer.mozilla.org', 'w3schools.com', 'geeksforgeeks.org', 'khanacademy.org',
  'coursera.org', 'edx.org', 'udemy.com', 'udacity.com', 'kaggle.com', 'harvard.edu', 'mit.edu', 'stanford.edu', 'codecademy.com', 'theodinproject.com',
  'roadmap.sh', 'web.dev', 'react.dev', 'nextjs.org', 'nodejs.org', 'python.org', 'typescriptlang.org', 'javascript.info', 'vuejs.org', 'angular.dev', 'svelte.dev',
  'tailwindcss.com', 'postgresql.org', 'mongodb.com', 'mysql.com', 'sqlbolt.com', 'docker.com', 'kubernetes.io', 'aws.amazon.com', 'cloud.google.com', 'microsoft.com',
  'google.com', 'android.com', 'flutter.dev', 'dart.dev', 'apple.com', 'swift.org', 'kotlinlang.org', 'go.dev', 'rust-lang.org', 'java.com', 'oracle.com', 'spring.io', 'djangoproject.com',
  'palletsprojects.com', 'tiangolo.com', 'pytorch.org', 'tensorflow.org', 'scikit-learn.org', 'pydata.org', 'mode.com', 'stratascratch.com', 'datacamp.com', 'matplotlib.org', 'jupyter.org', 'powerbi.com', 'linkedin.com', 'numpy.org', 'huggingface.co', 'deeplearning.ai', 'fast.ai',
  'openai.com', 'anthropic.com', 'langchain.com', 'n8n.io', 'figma.com', 'nngroup.com', 'interaction-design.org', 'uxdesign.cc', 'lawsofux.com', 'hubspot.com', 'semrush.com', 'ahrefs.com', 'moz.com',
  'investopedia.com', 'zerodha.com', 'nptel.ac.in', 'swayam.gov.in', 'duolingo.com', 'bbc.co.uk', 'wikipedia.org', 'medium.com', 'dev.to', 'leetcode.com', 'hackerrank.com', 'exercism.org', 'git-scm.com', 'atlassian.com',
  'tableau.com', 'excel-easy.com', 'tryhackme.com', 'hackthebox.com', 'owasp.org', 'portswigger.net', 'linuxjourney.com', 'blender.org', 'unity.com', 'unrealengine.com',
];
const TIMEOUT_MS = 4_000;

const isKnown = (host: string) => KNOWN_SITES.some((site) => host === site || host.endsWith(`.${site}`));
const isYouTube = (host: string) => /(^|\.)(youtube\.com|youtu\.be)$/.test(host);

export function searchUrl(title: string, video: boolean): string {
  const query = encodeURIComponent(title);
  return video ? `https://www.youtube.com/results?search_query=${query}` : `https://www.google.com/search?q=${query}`;
}

/** True when the page is there. A site that refuses robots still counts: only "no such page" and "no such site" do not. */
async function exists(url: URL): Promise<boolean> {
  // YouTube answers 200 for videos that do not exist; its embed lookup does not.
  const isVideo = isYouTube(url.hostname) && (url.hostname.endsWith('youtu.be') || /^\/(watch|playlist|shorts)/.test(url.pathname));
  const target = isVideo ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url.href)}` : url.href;
  try {
    const response = await fetch(target, {
      redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TomatoAI link check)', Accept: 'text/html,application/json' },
    });
    await response.body?.cancel().catch(() => {});
    return isVideo ? response.status === 200 || response.status === 401 || response.status === 403 : response.status !== 404 && response.status !== 410;
  } catch {
    return false;
  }
}

export interface CheckedLink { url: string; verified: boolean }

export async function checkLink(rawUrl: string, title: string, video: boolean): Promise<CheckedLink> {
  const fallback: CheckedLink = { url: searchUrl(title, video), verified: false };
  let url: URL;
  try { url = new URL(rawUrl); } catch { return fallback; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return fallback;
  if (url.port || url.username || !isKnown(url.hostname)) return fallback;
  url.protocol = 'https:';
  return (await exists(url)) ? { url: url.href, verified: true } : fallback;
}
