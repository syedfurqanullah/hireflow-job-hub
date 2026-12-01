
// ============================================
// API Configuration
// ============================================

const PROXY_API_BASE_URL = "/api/adzuna";

const API_CACHE_KEY = "hireflow:adzuna-api-cache:v1";

const API_CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
const API_STALE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

const API_REQUEST_TIMEOUT = 20 * 1000; // 20 seconds
const API_RETRY_DELAY = 800; // 800 milliseconds
const API_CACHE_LIMIT = 15;


// ============================================
// Cache Helpers
// ============================================

// Creates a consistent cache key regardless of parameter order.
const getApiCacheKey = (endpoint, params) => {
  const normalizedParams = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => [key, String(value)])
    .sort(([first], [second]) => first.localeCompare(second));

  const queryString = new URLSearchParams(normalizedParams).toString();

  return `${endpoint.replace(/^\/+/, "")}?${queryString}`;
};


// Reads cached API responses from session storage.
const readApiCache = () => {
  try {
    const storedCache = sessionStorage.getItem(API_CACHE_KEY);
    const cache = JSON.parse(storedCache || "{}");

    // Prevent invalid storage data from breaking API requests.
    if (!cache || typeof cache !== "object" || Array.isArray(cache)) {
      return {};
    }

    return cache;
  } catch {
    return {};
  }
};


// Saves the latest 15 cache entries.
const writeApiCache = (cache) => {
  try {
    const recentEntries = Object.entries(cache).slice(-API_CACHE_LIMIT);

    sessionStorage.setItem(
      API_CACHE_KEY,
      JSON.stringify(Object.fromEntries(recentEntries)),
    );
  } catch {
    // API requests should continue working even if storage is unavailable.
  }
};


// ============================================
// Error Handling
// ============================================

// Returns user-friendly messages for API errors.
const getErrorMessage = (status) => {
  if (status === 429) {
    return "The job feed is busy right now. Please try again in a moment.";
  }

  if (status >= 500 || status === 401 || status === 403) {
    return "Live job listings are temporarily unavailable. Please try again shortly.";
  }

  return "We couldn't load job listings. Please try again.";
};


// Identifies temporary network errors that can be retried.
const isTemporaryNetworkError = (error) => {
  return /timed out|could not reach the adzuna service/i.test(
    error?.message || "",
  );
};


// Determines whether stale cached data can be used for an error.
const canUseStaleCache = (error) => {
  return (
    error?.status === 429 ||
    [502, 503, 504].includes(error?.status) ||
    isTemporaryNetworkError(error)
  );
};


// ============================================
// API Request
// ============================================

// Sends a request through our backend proxy.
const apiGetThroughProxy = async (endpoint, params = {}) => {
  const url = new URL(PROXY_API_BASE_URL, window.location.origin);

  url.searchParams.set("endpoint", endpoint.replace(/^\/+/, ""));

  // Add valid query parameters to the request URL.
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim()) {
      url.searchParams.set(key, String(value));
    }
  });

  const controller = new AbortController();

  const timeout = window.setTimeout(
    () => controller.abort(),
    API_REQUEST_TIMEOUT,
  );

  try {
    const response = await fetch(url, {
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
      console.error("Adzuna request failed:", {
        status: response.status,
        payload,
      });

      const error = new Error(getErrorMessage(response.status));

      error.status = response.status;

      throw error;
    }

    return payload;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Adzuna request timed out. Please try again.", {
        cause: error,
      });
    }

    if (error instanceof TypeError) {
      throw new Error(
        "Could not reach the Adzuna service. Check your connection and try again.",
        { cause: error },
      );
    }

    throw error;
  } finally {
    window.clearTimeout(timeout);
  }
};


// ============================================
// Main API Function
// ============================================

// Handles caching, API requests, retry and stale fallback.
export const apiGet = async (endpoint, params = {}) => {
  const cache = readApiCache();

  const cacheKey = getApiCacheKey(endpoint, params);
  const cached = cache[cacheKey];

  const cacheAge = cached
    ? Date.now() - cached.timestamp
    : Infinity;

  // Return fresh cached data without making another request.
  if (cached && cacheAge < API_CACHE_DURATION) {
    return cached.payload;
  }

  // Saves a successful response in the cache.
  const savePayload = (payload) => {
    delete cache[cacheKey];

    cache[cacheKey] = {
      timestamp: Date.now(),
      payload,
    };

    writeApiCache(cache);

    return payload;
  };

  try {
    const payload = await apiGetThroughProxy(endpoint, params);

    return savePayload(payload);
  } catch (error) {
    // Only temporary network errors trigger a retry.
    if (!isTemporaryNetworkError(error)) {
      if (
        cached &&
        Date.now() - cached.timestamp < API_STALE_DURATION &&
        canUseStaleCache(error)
      ) {
        return cached.payload;
      }

      throw error;
    }

    // Wait briefly before retrying the failed request.
    await new Promise((resolve) => {
      window.setTimeout(resolve, API_RETRY_DELAY);
    });

    try {
      const payload = await apiGetThroughProxy(endpoint, params);

      return savePayload(payload);
    } catch (retryError) {
      // Use older cached data if the retry also fails.
      if (
        cached &&
        Date.now() - cached.timestamp < API_STALE_DURATION &&
        canUseStaleCache(retryError)
      ) {
        return cached.payload;
      }

      throw retryError;
    }
  }
};
