import { SWRConfiguration } from "swr";

/**
 * Default SWR configuration for the backoffice app.
 * Provides request deduplication, caching, and revalidation.
 */
export const swrConfig: SWRConfiguration = {
  revalidateOnFocus: false, // Don't revalidate when window regains focus
  revalidateOnReconnect: true, // Revalidate when network reconnects
  dedupingInterval: 2000, // Dedupe requests within 2 seconds
  focusThrottleInterval: 5000, // Throttle focus revalidation to 5 seconds
  errorRetryCount: 3, // Retry failed requests 3 times
  errorRetryInterval: 5000, // Wait 5 seconds between retries
  shouldRetryOnError: (error) => {
    // Retry on network errors, but not on 4xx errors
    if (error?.status >= 400 && error?.status < 500) {
      return false;
    }
    return true;
  },
};
