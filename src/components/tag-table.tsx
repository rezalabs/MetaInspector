"use client";

import { useState, useCallback } from "react";
import { MetaTag } from "@/lib/types";
import { TAG_SOURCE_LABELS, CLIPBOARD_FEEDBACK_MS } from "@/lib/constants";

interface TagTableProps {
  tags: MetaTag[];
}

function badgeClass(source: MetaTag["source"]): string {
  const map: Record<MetaTag["source"], string> = {
    og: "badge badge-og",
    twitter: "badge badge-twitter",
    meta: "badge badge-meta",
    link: "badge badge-link",
  };
  return map[source];
}

export default function TagTable({ tags }: TagTableProps) {
  const [filter, setFilter] = useState<string>("all");
  const [copied, setCopied] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(
    new Set()
  );

  const indexedTags = tags.map((tag, index) => ({
    tag,
    index,
  }));

  const filteredTags =
    filter === "all"
      ? indexedTags
      : indexedTags.filter(({ tag }) => tag.source === filter);

  const sources = Array.from(
    new Set(tags.map((t) => t.source))
  );

  const handleCopy = useCallback(
    (content: string, key: string) => {
      navigator.clipboard.writeText(content).then(() => {
        setCopied(key);
        setTimeout(() => setCopied(null), CLIPBOARD_FEEDBACK_MS);
      }).catch(() => {
        // Clipboard API unavailable (insecure context or denied permission)
      });
    },
    []
  );

  const handleCopyAll = useCallback(() => {
    const text = filteredTags
      .map(({ tag }) => `${tag.property}: ${tag.content}`)
      .join("\n");
    navigator.clipboard.writeText(text).then(() => {
      setCopied("__all__");
      setTimeout(() => setCopied(null), CLIPBOARD_FEEDBACK_MS);
    }).catch(() => {
      // Clipboard API unavailable (insecure context or denied permission)
    });
  }, [filteredTags]);

  const toggleExpand = useCallback((key: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  if (tags.length === 0) return null;

  return (
    <div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "0.75rem",
          flexWrap: "wrap",
          gap: "0.5rem",
        }}
      >
        <h2 className="section-title" style={{ margin: 0 }}>
          Raw Meta Tags
          <span
            style={{
              fontSize: "0.8125rem",
              fontWeight: 400,
              color: "var(--color-text-muted)",
              marginLeft: "0.5rem",
            }}
          >
            ({filteredTags.length})
          </span>
        </h2>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <div
            style={{ display: "flex", gap: "0.25rem" }}
            role="tablist"
            aria-label="Filter by tag source"
          >
            <FilterButton
              active={filter === "all"}
              onClick={() => setFilter("all")}
              label="All"
            />
            {sources.map((s) => (
              <FilterButton
                key={s}
                active={filter === s}
                onClick={() => setFilter(s)}
                label={TAG_SOURCE_LABELS[s] ?? s}
              />
            ))}
          </div>
          <button
            onClick={handleCopyAll}
            title="Copy all visible tags to clipboard"
            aria-label="Copy all visible tags to clipboard"
            style={{
              padding: "0.25rem 0.625rem",
              fontSize: "0.75rem",
              fontWeight: 500,
              fontFamily: "var(--font-body)",
              color:
                copied === "__all__"
                  ? "var(--color-success)"
                  : "var(--color-text-secondary)",
              background: "transparent",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-sm)",
              cursor: "pointer",
              transition: "all var(--transition-fast)",
            }}
          >
            {copied === "__all__" ? "✓ Copied" : "Copy All"}
          </button>
        </div>
      </div>

      <div
        className="card"
        style={{
          overflow: "auto",
          maxHeight: "400px",
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            fontSize: "0.8125rem",
          }}
        >
          <thead>
            <tr>
              <th style={thStyle}>Source</th>
              <th style={thStyle}>Property</th>
              <th style={thStyle}>Content</th>
              <th style={{ ...thStyle, width: "50px" }}>
                <span className="sr-only">Copy</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredTags.map(({ tag, index }) => {
              const key = `${tag.property}-${index}`;
              const isExpanded = expandedRows.has(key);
              return (
                <tr
                  key={key}
                  style={{
                    borderBottom:
                      "1px solid var(--color-bg-muted)",
                  }}
                >
                  <td style={tdStyle}>
                    <span className={badgeClass(tag.source)}>
                      {TAG_SOURCE_LABELS[tag.source] ??
                        tag.source}
                    </span>
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      fontWeight: 500,
                      fontFamily: "monospace",
                      fontSize: "0.75rem",
                    }}
                  >
                    {tag.property}
                  </td>
                  <td
                    style={{
                      ...tdStyle,
                      maxWidth: isExpanded ? "none" : "300px",
                      overflow: "hidden",
                      textOverflow: isExpanded
                        ? "clip"
                        : "ellipsis",
                      whiteSpace: isExpanded
                        ? "pre-wrap"
                        : "nowrap",
                      wordBreak: isExpanded
                        ? "break-all"
                        : "normal",
                      cursor: "pointer",
                    }}
                    title={
                      isExpanded
                        ? "Click to collapse"
                        : "Click to expand full content"
                    }
                    onClick={() => toggleExpand(key)}
                  >
                    {tag.content}
                  </td>
                  <td style={tdStyle}>
                    <button
                      className="copy-btn"
                      onClick={() =>
                        handleCopy(tag.content, key)
                      }
                      aria-label={`Copy ${tag.property} value`}
                      title="Copy to clipboard"
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: "4px",
                        color:
                          copied === key
                            ? "var(--color-success)"
                            : "var(--color-text-muted)",
                        fontSize: "0.875rem",
                        transition:
                          "color var(--transition-fast)",
                      }}
                    >
                      {copied === key ? "✓" : "⎘"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FilterButton({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      style={{
        padding: "0.25rem 0.625rem",
        fontSize: "0.75rem",
        fontWeight: active ? 600 : 400,
        fontFamily: "var(--font-body)",
        color: active
          ? "var(--color-accent)"
          : "var(--color-text-secondary)",
        background: active
          ? "var(--color-accent-light)"
          : "transparent",
        border: "1px solid",
        borderColor: active
          ? "var(--color-accent)"
          : "transparent",
        borderRadius: "var(--radius-sm)",
        cursor: "pointer",
        transition: "all var(--transition-fast)",
      }}
    >
      {label}
    </button>
  );
}

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "0.625rem 0.75rem",
  fontWeight: 600,
  fontSize: "0.6875rem",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  color: "var(--color-text-muted)",
  borderBottom: "1px solid var(--color-border)",
  position: "sticky",
  top: 0,
  background: "var(--color-bg-card)",
  zIndex: 1,
};

const tdStyle: React.CSSProperties = {
  padding: "0.5rem 0.75rem",
  verticalAlign: "middle",
};
