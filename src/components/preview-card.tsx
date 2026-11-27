"use client";

import { useState, useCallback, KeyboardEvent } from "react";
import { ScrapeResult, PlatformId } from "@/lib/types";
import { PLATFORM_TABS } from "@/lib/constants";
import FacebookPreview from "./previews/facebook";
import TwitterPreview from "./previews/twitter";
import LinkedInPreview from "./previews/linkedin";
import DiscordPreview from "./previews/discord";
import SlackPreview from "./previews/slack";

interface PreviewCardProps {
  data: ScrapeResult;
}

const PLATFORM_ICONS: Record<PlatformId, string> = {
  facebook: "f",
  twitter: "𝕏",
  linkedin: "in",
  discord: "D",
  slack: "S",
};

function renderPreview(
  platform: PlatformId,
  data: ScrapeResult
) {
  switch (platform) {
    case "facebook":
      return <FacebookPreview data={data} />;
    case "twitter":
      return <TwitterPreview data={data} />;
    case "linkedin":
      return <LinkedInPreview data={data} />;
    case "discord":
      return <DiscordPreview data={data} />;
    case "slack":
      return <SlackPreview data={data} />;
  }
}

export default function PreviewCard({
  data,
}: PreviewCardProps) {
  const [active, setActive] = useState<PlatformId>(
    "facebook"
  );

  const handleTabKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const ids = PLATFORM_TABS.map((t) => t.id);
      const idx = ids.indexOf(active);
      let next = idx;

      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        next = (idx + 1) % ids.length;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        next = (idx - 1 + ids.length) % ids.length;
      } else if (e.key === "Home") {
        e.preventDefault();
        next = 0;
      } else if (e.key === "End") {
        e.preventDefault();
        next = ids.length - 1;
      } else {
        return;
      }

      setActive(ids[next]);
      const el = document.getElementById(`tab-${ids[next]}`);
      el?.focus();
    },
    [active]
  );

  return (
    <div>
      <h2 className="section-title">Platform Previews</h2>

      {/* Tab bar */}
      <div
        role="tablist"
        aria-label="Platform preview tabs"
        onKeyDown={handleTabKeyDown}
        style={{
          display: "flex",
          gap: "2px",
          marginBottom: "1rem",
          borderBottom: "1px solid var(--color-border)",
          paddingBottom: 0,
          overflowX: "auto",
        }}
      >
        {PLATFORM_TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={active === tab.id}
            aria-controls={`panel-${tab.id}`}
            tabIndex={active === tab.id ? 0 : -1}
            onClick={() => setActive(tab.id)}
            style={{
              padding: "0.625rem 1rem",
              fontSize: "0.8125rem",
              fontWeight: active === tab.id ? 600 : 400,
              fontFamily: "var(--font-body)",
              color:
                active === tab.id
                  ? "var(--color-accent)"
                  : "var(--color-text-secondary)",
              background: "transparent",
              border: "none",
              borderBottom: `2px solid ${
                active === tab.id
                  ? "var(--color-accent)"
                  : "transparent"
              }`,
              cursor: "pointer",
              transition: "all var(--transition-fast)",
              display: "flex",
              alignItems: "center",
              gap: "0.375rem",
              whiteSpace: "nowrap",
              marginBottom: "-1px",
            }}
          >
            <span
              style={{
                fontSize: "0.875rem",
                lineHeight: 1,
              }}
            >
              {PLATFORM_ICONS[tab.id]}
            </span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab panels */}
      {PLATFORM_TABS.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`panel-${tab.id}`}
          aria-labelledby={`tab-${tab.id}`}
          hidden={active !== tab.id}
          style={{
            padding: "1rem",
            background: tab.id === "discord"
              ? "#2b2d31"
              : "var(--color-bg-muted)",
            borderRadius: "var(--radius-md)",
            display: active === tab.id ? "flex" : "none",
            justifyContent: "center",
          }}
        >
          {renderPreview(tab.id, data)}
        </div>
      ))}
    </div>
  );
}
