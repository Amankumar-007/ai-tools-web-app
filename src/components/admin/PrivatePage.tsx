/**
 * Rendered first on admin pages. The inline script runs while the HTML is parsed, before the
 * lazily-loaded Google Analytics and the live-visitor ping, so the secret admin address is never
 * reported to either. It also strips the address from the Referer of any link followed from here
 * (the middleware sends Referrer-Policy: no-referrer too).
 */
export default function PrivatePage() {
  return (
    <script
      // eslint-disable-next-line react/no-danger
      dangerouslySetInnerHTML={{ __html: "window.__tomatoPrivate=true;window['ga-disable-G-YDZ0RQNZ2M']=true;" }}
    />
  );
}
