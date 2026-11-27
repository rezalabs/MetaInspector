import { ScrapeResult } from "@/lib/types";
import { extractDomain } from "@/lib/validators";

interface TwitterPreviewProps {
  data: ScrapeResult;
}

export default function TwitterPreview({
  data,
}: TwitterPreviewProps) {
  const cardType = data.twitterCard || "summary";
  const title = data.twitterTitle || data.title || "No title";
  const description =
    data.twitterDescription || data.description || "";
  const domain = extractDomain(data.finalUrl);
  const imageUrl =
    data.twitterImage || data.image?.url || "";
  const isLargeImage =
    cardType === "summary_large_image" && !!imageUrl;

  if (isLargeImage) {
    return (
      <div
        style={{
          maxWidth: 504,
          borderRadius: 16,
          overflow: "hidden",
          border: "1px solid #cfd9de",
          background: "#ffffff",
          fontFamily:
            '"Chirp", -apple-system, "DM Sans", sans-serif',
        }}
      >
        {/* Large image on top */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={data.image?.alt || title}
          style={{
            width: "100%",
            aspectRatio: "2 / 1",
            objectFit: "cover",
            display: "block",
          }}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
        <div style={{ padding: "12px 12px 12px 12px" }}>
          <div
            style={{
              fontSize: 15,
              lineHeight: "20px",
              color: "#536471",
            }}
          >
            {domain}
          </div>
          <div
            style={{
              fontSize: 15,
              lineHeight: "20px",
              fontWeight: 700,
              color: "#0f1419",
              marginTop: 2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </div>
          {description && (
            <div
              style={{
                fontSize: 15,
                lineHeight: "20px",
                color: "#536471",
                marginTop: 2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
              }}
            >
              {description}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* summary card: small thumbnail on the left */
  return (
    <div
      style={{
        maxWidth: 504,
        borderRadius: 16,
        overflow: "hidden",
        border: "1px solid #cfd9de",
        background: "#ffffff",
        display: "flex",
        fontFamily:
          '"Chirp", -apple-system, "DM Sans", sans-serif',
      }}
    >
      {/* Thumbnail */}
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={data.image?.alt || title}
          style={{
            width: 125,
            minHeight: 125,
            objectFit: "cover",
            display: "block",
            flexShrink: 0,
          }}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <div
          style={{
            width: 125,
            minHeight: 125,
            background: "#eff3f4",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            color: "#536471",
            fontSize: 12,
          }}
        >
          No image
        </div>
      )}

      {/* Text */}
      <div
        style={{
          padding: "12px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          overflow: "hidden",
          flex: 1,
        }}
      >
        <div
          style={{
            fontSize: 15,
            lineHeight: "20px",
            color: "#536471",
          }}
        >
          {domain}
        </div>
        <div
          style={{
            fontSize: 15,
            lineHeight: "20px",
            fontWeight: 700,
            color: "#0f1419",
            marginTop: 2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </div>
        {description && (
          <div
            style={{
              fontSize: 15,
              lineHeight: "20px",
              color: "#536471",
              marginTop: 2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
            }}
          >
            {description}
          </div>
        )}
      </div>
    </div>
  );
}
