export const MAX_FETCH_SIZE_BYTES = 5 * 1024 * 1024;
export const FETCH_TIMEOUT_MS = 15_000;
export const MAX_URL_LENGTH = 2048;
export const MAX_REDIRECTS = 5;

export const GOOGLEBOT_USER_AGENT =
  "Mozilla/5.0 (compatible; Googlebot/2.1; " +
  "+http://www.google.com/bot.html)";

export const ACCEPT_HTML_HEADER =
  "text/html,application/xhtml+xml," +
  "application/xml;q=0.9,*/*;q=0.8";

export const CLIPBOARD_FEEDBACK_MS = 1500;

export const API_SCRAPE_ENDPOINT = "/api/scrape";

export const PLATFORM_TABS = [
  { id: "facebook" as const, label: "Facebook" },
  { id: "twitter" as const, label: "X (Twitter)" },
  { id: "linkedin" as const, label: "LinkedIn" },
  { id: "discord" as const, label: "Discord" },
  { id: "slack" as const, label: "Slack" },
] as const;

export const TAG_SOURCE_LABELS: Record<string, string> = {
  og: "Open Graph",
  twitter: "Twitter Card",
  meta: "HTML Meta",
  link: "Link Element",
};

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 30;
