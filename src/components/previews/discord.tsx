import { ScrapeResult } from "@/lib/types";
import { extractDomain, sanitizeHexColor } from "@/lib/validators";

interface DiscordPreviewProps {
  data: ScrapeResult;
}

export default function DiscordPreview({
  data,
}: DiscordPreviewProps) {
  const title = data.title || "";
  const description = data.description || "";
  const siteName = data.siteName || extractDomain(data.finalUrl);
  const imageUrl = data.image?.url || "";
  const accentColor = sanitizeHexColor(
    data.themeColor,
    "#1a1714"
  );

  return (
    <div
      style={{
        maxWidth: 520,
        background: "#2b2d31",
        borderRadius: 4,
        padding: 16,
        fontFamily:
          '"gg sans", "DM Sans", "Noto Sans", sans-serif',
      }}
    >
      {/* Embed card */}
      <div
        style={{
          display: "flex",
          borderLeft: `4px solid ${accentColor}`,
          borderRadius: 4,
          background: "#2f3136",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "8px 16px 16px 12px",
            flex: 1,
            minWidth: 0,
          }}
        >
          {/* Site name */}
          {siteName && (
            <div
              style={{
                fontSize: 12,
                lineHeight: "16px",
                fontWeight: 400,
                color: "#b5bac1",
                marginBottom: 2,
              }}
            >
              {siteName}
            </div>
          )}

          {/* Title as link */}
          {title && (
            <div
              style={{
                fontSize: 16,
                lineHeight: "20px",
                fontWeight: 600,
                color: "#00a8fc",
                marginBottom: 8,
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              }}
            >
              {title}
            </div>
          )}

          {/* Description */}
          {description && (
            <div
              style={{
                fontSize: 14,
                lineHeight: "18px",
                color: "#dbdee1",
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
              }}
            >
              {description}
            </div>
          )}

          {/* Large image below text for summary_large_image */}
          {imageUrl &&
            data.twitterCard === "summary_large_image" && (
              <div style={{ marginTop: 16 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt={data.image?.alt || title}
                  style={{
                    maxWidth: 400,
                    maxHeight: 300,
                    borderRadius: 4,
                    objectFit: "cover",
                  }}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            )}
        </div>

        {/* Thumbnail on the right for summary cards */}
        {imageUrl &&
          data.twitterCard !== "summary_large_image" && (
            <div
              style={{
                width: 80,
                height: 80,
                margin: "8px 16px 8px 0",
                flexShrink: 0,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={data.image?.alt || title}
                style={{
                  width: "100%",
                  height: "100%",
                  borderRadius: 4,
                  objectFit: "cover",
                }}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          )}
      </div>
    </div>
  );
}
