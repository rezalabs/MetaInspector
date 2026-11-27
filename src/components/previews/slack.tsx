import { ScrapeResult } from "@/lib/types";
import { extractDomain } from "@/lib/validators";

interface SlackPreviewProps {
  data: ScrapeResult;
}

export default function SlackPreview({
  data,
}: SlackPreviewProps) {
  const title = data.title || "";
  const description = data.description || "";
  const siteName = data.siteName || extractDomain(data.finalUrl);
  const imageUrl = data.image?.url || "";
  const favicon = data.favicon || "";

  return (
    <div
      style={{
        maxWidth: 560,
        background: "#ffffff",
        padding: 12,
        fontFamily:
          '"Slack-Lato", "DM Sans", "Lato", sans-serif',
      }}
    >
      <div
        style={{
          display: "flex",
          borderLeft: "4px solid #e0e0e0",
          paddingLeft: 12,
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          {/* Service name with favicon */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              marginBottom: 4,
            }}
          >
            {favicon && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={favicon}
                alt=""
                aria-hidden="true"
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 3,
                }}
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            )}
            <span
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "#1d1c1d",
              }}
            >
              {siteName}
            </span>
          </div>

          {/* Title */}
          {title && (
            <div
              style={{
                fontSize: 15,
                lineHeight: "20px",
                fontWeight: 700,
                color: "#1264a3",
                marginBottom: 4,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </div>
          )}

          {/* Description */}
          {description && (
            <div
              style={{
                fontSize: 15,
                lineHeight: "20px",
                color: "#1d1c1d",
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

          {/* Image */}
          {imageUrl && (
            <div style={{ marginTop: 8 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={data.image?.alt || title}
                style={{
                  maxWidth: 360,
                  maxHeight: 200,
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
    </div>
  );
}
