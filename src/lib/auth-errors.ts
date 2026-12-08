/**
 * Plain-language messages for sign-in and sign-up failures. The auth service answers in technical English
 * ("Failed to fetch", "Invalid login credentials"); people need to know what to do next.
 */
export function friendlyAuthError(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const name = typeof error === 'object' && error && 'name' in error ? String((error as { name?: unknown }).name) : ''
  const code = typeof error === 'object' && error && 'code' in error ? String((error as { code?: unknown }).code ?? '') : ''
  const raw = typeof error === 'string' ? error : typeof error === 'object' && error && 'message' in error ? String((error as { message?: unknown }).message ?? '') : ''
  const text = `${raw} ${code}`.toLowerCase()

  // Could not reach the service at all: no connection, a blocked network, or no answer in time.
  if (name === 'AuthRetryableFetchError' || name === 'TimeoutError' || name === 'AbortError' || /failed to fetch|fetch failed|networkerror|network request failed|load failed|timed out|timeout|aborted|econn|enotfound/.test(text)) {
    return "We can't reach the sign-in service right now. Check your internet connection and try again. If you are on a work or school network, try mobile data."
  }
  if (/invalid login credentials|invalid_credentials/.test(text)) return "That email and password don't match. Check them, or use Forgot password to reset it."
  if (/email not confirmed|email_not_confirmed/.test(text)) return 'Please confirm your email first: open the link we sent you, then sign in.'
  if (/already registered|already been registered|user_already_exists|email_exists/.test(text)) return 'An account with this email already exists. Sign in instead, or use Forgot password.'
  if (/rate limit|over_email_send_rate_limit|too many requests|over_request_rate_limit/.test(text)) return 'Too many attempts or emails in a short time. Wait a few minutes and try again, or continue with Google.'
  if (/signups? not allowed|signup_disabled/.test(text)) return 'New sign-ups are switched off right now. Please try again later.'
  if (/password should be at least|weak_password/.test(text)) return raw || 'Choose a stronger password (at least 8 characters).'
  if (/otp_expired|expired|invalid or has expired/.test(text)) return 'That link or code has expired. Request a new one and try again.'
  return raw || fallback
}

/**
 * fetch that gives up after `ms` instead of hanging for minutes when the network black-holes a request.
 * The caller's own abort signal is still honoured.
 */
export function fetchWithTimeout(ms = 20_000): typeof fetch {
  return (input, init) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new DOMException('The sign-in service took too long to answer.', 'TimeoutError')), ms)
    const outer = init?.signal
    if (outer) {
      if (outer.aborted) controller.abort(outer.reason)
      else outer.addEventListener('abort', () => controller.abort(outer.reason), { once: true })
    }
    return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer))
  }
}
