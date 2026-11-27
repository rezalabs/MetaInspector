import { ScrapeResult } from "@/lib/types";
import { extractDomain } from "@/lib/validators";

interface LinkedInPreviewProps {
  data: ScrapeResult;
}

export default function LinkedInPreview({
  data,
}: LinkedInPreviewProps) {
  const title = data.title || "No title";
  const description = data.description || "";
  const imageUrl = data.image?.url || "";
  const domain = extractDomain(data.finalUrl);

  return (
    <div
      style={{
        maxWidth: 552,
        borderRadius: 2,
        overflow: "hidden",
        border: "1px solid #e0dfdc",
        background: "#ffffff",
        fontFamily:
          '-apple-system, system-ui, "DM Sans", sans-serif',
      }}
    >
      {/* Image */}
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={data.image?.alt || title}
          style={{
            width: "100%",
            aspectRatio: "1.91 / 1",
            objectFit: "cover",
            display: "block",
          }}
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <div
          style={{
            width: "100%",
            aspectRatio: "1.91 / 1",
            background: "#f3f2ef",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#86888a",
            fontSize: 14,
          }}
        >
          No image available
        </div>
      )}

      {/* Content */}
      <div
        style={{
          padding: "8px 16px 12px",
          background: "#f3f2ef",
        }}
      >
        <div
          style={{
            fontSize: 14,
            lineHeight: "20px",
            fontWeight: 600,
            color: "rgba(0,0,0,0.9)",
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
              fontSize: 12,
              lineHeight: "16px",
              color: "rgba(0,0,0,0.6)",
              marginTop: 2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "-webkit-box",
              WebkitLineClamp: 1,
              WebkitBoxOrient: "vertical",
            }}
          >
            {description}
          </div>
        )}
        <div
          style={{
            fontSize: 12,
            lineHeight: "16px",
            color: "rgba(0,0,0,0.6)",
            marginTop: 2,
          }}
        >
          {domain}
        </div>
      </div>
    </div>
  );
}
