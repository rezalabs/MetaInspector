import { ScrapeResult } from "@/lib/types";
import { extractDomain } from "@/lib/validators";

interface FacebookPreviewProps {
  data: ScrapeResult;
}

export default function FacebookPreview({
  data,
}: FacebookPreviewProps) {
  const domain = extractDomain(data.finalUrl).toUpperCase();
  const title = data.title || "No title";
  const description = data.description || "";

  return (
    <div
      style={{
        maxWidth: 527,
        borderRadius: 0,
        overflow: "hidden",
        border: "1px solid #dadde1",
        background: "#f2f3f5",
        fontFamily:
          'Helvetica, Arial, "DM Sans", sans-serif',
      }}
    >
      {/* Image area */}
      {data.image?.url ? (
        <div style={{ position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.image.url}
            alt={data.image.alt || title}
            style={{
              width: "100%",
              aspectRatio: "1.91 / 1",
              objectFit: "cover",
              display: "block",
            }}
            onError={(e) => {
              const parent = e.currentTarget.parentElement;
              e.currentTarget.style.display = "none";
              if (parent) {
                const placeholder =
                  document.createElement("div");
                placeholder.textContent =
                  "Image failed to load";
                Object.assign(placeholder.style, {
                  width: "100%",
                  aspectRatio: "1.91 / 1",
                  background: "#e4e6eb",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#8a8d91",
                  fontSize: "14px",
                });
                parent.appendChild(placeholder);
              }
            }}
          />
        </div>
      ) : (
        <div
          style={{
            width: "100%",
            aspectRatio: "1.91 / 1",
            background: "#e4e6eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#8a8d91",
            fontSize: 14,
          }}
        >
          No image available
        </div>
      )}

      {/* Text content */}
      <div
        style={{
          padding: "10px 12px",
          borderTop: "1px solid #dadde1",
          background: "#f2f3f5",
        }}
      >
        <div
          style={{
            fontSize: 12,
            lineHeight: "16px",
            color: "#606770",
            textTransform: "uppercase",
            letterSpacing: "0.02em",
          }}
        >
          {domain}
        </div>
        <div
          style={{
            fontSize: 16,
            lineHeight: "20px",
            fontWeight: 600,
            color: "#1d2129",
            marginTop: 3,
            overflow: "hidden",
            textOverflow: "ellipsis",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
          }}
        >
          {title}
        </div>
        {description && (
          <div
            style={{
              fontSize: 14,
              lineHeight: "20px",
              color: "#606770",
              marginTop: 3,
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
      </div>
    </div>
  );
}
