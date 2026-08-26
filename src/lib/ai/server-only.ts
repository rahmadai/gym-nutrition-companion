/**
 * Keep the provider boundary server-only even when the project is consumed
 * outside a Next.js route handler. In the browser, OpenRouter credentials are
 * never available and provider calls fail fast rather than being attempted.
 */
export function assertServerOnly(): void {
  if (typeof window !== 'undefined') {
    throw new Error('The AI provider can only be used on the server.');
  }
}
