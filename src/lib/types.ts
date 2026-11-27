export interface MetaTag {
  property: string;
  content: string;
  source: "og" | "twitter" | "meta" | "link";
}

export interface ImageInfo {
  url: string;
  width?: number;
  height?: number;
  alt?: string;
  type?: string;
}

export interface ScrapeResult {
  url: string;
  finalUrl: string;
  title: string;
  description: string;
  siteName: string;
  type: string;
  locale: string;
  image: ImageInfo | null;
  twitterCard: string;
  twitterSite: string;
  twitterCreator: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  themeColor: string;
  favicon: string;
  canonicalUrl: string;
  author: string;
  publishedTime: string;
  rawTags: MetaTag[];
}

export interface ScrapeResponse {
  success: boolean;
  data: ScrapeResult | null;
  error: string | null;
  scrapedAt: string;
}

export type PlatformId =
  | "facebook"
  | "twitter"
  | "linkedin"
  | "discord"
  | "slack";
