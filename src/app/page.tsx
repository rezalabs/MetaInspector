"use client";

import { useState, useCallback, useRef } from "react";
import { ScrapeResult, ScrapeResponse } from "@/lib/types";
import { API_SCRAPE_ENDPOINT } from "@/lib/constants";
import UrlInput from "@/components/url-input";
import TagTable from "@/components/tag-table";
import PreviewCard from "@/components/preview-card";
import Logo from "@/components/logo";
import { extractDomain, isRedirected } from "@/lib/validators";

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ScrapeResult | null>(
    null
  );
  const [error, setError] = useState("");
  const [scrapedUrl, setScrapedUrl] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleSubmit = useCallback(async (url: string) => {
    // Abort any in-flight request to prevent race conditions
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError("");
    setResult(null);
    setScrapedUrl(url);

    try {
      const response = await fetch(API_SCRAPE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
        signal: controller.signal,
      });
      if (abortControllerRef.current !== controller) return;

      let data: ScrapeResponse;
      try {
        data = await response.json();
      } catch {
        if (abortControllerRef.current !== controller) return;
        setError(
          `Server returned an invalid response (HTTP ${response.status}). Try again.`
        );
        return;
      }

      if (!data.success || !data.data) {
        setError(
          data.error ?? "Failed to scrape URL"
        );
        return;
      }

      setResult(data.data);
    } catch (err: unknown) {
      if (abortControllerRef.current !== controller) return;
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Network error. Check your connection."
      );
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, []);

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Header */}
      <header
        style={{
          padding: "1.5rem 2rem",
          borderBottom: "1px solid var(--color-border)",
          background: "var(--color-bg-card)",
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <Logo size={36} />
          <div>
            <h1
              style={{
                fontSize: "1.375rem",
                fontWeight: 700,
                lineHeight: 1.2,
                letterSpacing: "-0.01em",
              }}
            >
              MetaInspector
            </h1>
            <p
              style={{
                fontSize: "0.8125rem",
                color: "var(--color-text-secondary)",
                lineHeight: 1.3,
                marginTop: "1px",
              }}
            >
              Debug &amp; preview meta tags across every
              platform
            </p>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div
        style={{
          flex: 1,
          maxWidth: 1080,
          margin: "0 auto",
          width: "100%",
          padding: "2rem 2rem 4rem",
          display: "flex",
          flexDirection: "column",
          gap: "2rem",
        }}
      >
        {/* Input section */}
        <section aria-label="URL input">
          <UrlInput
            onSubmit={handleSubmit}
            isLoading={isLoading}
            onCancel={() => {
              abortControllerRef.current?.abort();
            }}
          />
        </section>

        {/* Error display with recovery actions */}
        {error && (
          <div
            role="alert"
            style={{
              padding: "0.75rem 1rem",
              background: "var(--color-error-bg)",
              border: "1px solid var(--color-error)",
              borderRadius: "var(--radius-md)",
              color: "var(--color-error)",
              fontSize: "0.875rem",
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.75rem",
              flexWrap: "wrap",
            }}
          >
            <span>
              <strong>Error:</strong> {error}
            </span>
            <div style={{ display: "flex", gap: "0.5rem", flexShrink: 0 }}>
              {scrapedUrl && (
                <button
                  onClick={() => handleSubmit(scrapedUrl)}
                  style={{
                    padding: "0.25rem 0.75rem",
                    fontSize: "0.8125rem",
                    fontWeight: 600,
                    fontFamily: "var(--font-body)",
                    color: "var(--color-error)",
                    background: "transparent",
                    border: "1px solid var(--color-error)",
                    borderRadius: "var(--radius-sm)",
                    cursor: "pointer",
                  }}
                >
                  Retry
                </button>
              )}
              <button
                onClick={() => setError("")}
                aria-label="Dismiss error"
                style={{
                  padding: "0.25rem 0.5rem",
                  fontSize: "0.875rem",
                  fontFamily: "var(--font-body)",
                  color: "var(--color-error)",
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "3rem",
              gap: "1rem",
            }}
          >
            <span className="spinner" style={{
              width: 32,
              height: 32,
              borderWidth: 3,
            }} />
            <p
              style={{
                color: "var(--color-text-secondary)",
                fontSize: "0.875rem",
              }}
            >
              Fetching meta tags from{" "}
              <strong>{extractDomain(scrapedUrl)}</strong>
              …
            </p>
          </div>
        )}

        {/* Results */}
        {result && !isLoading && (
          <>
            {/* Summary bar */}
            <div
              className="card"
              style={{
                padding: "0.75rem 1rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "0.5rem",
                fontSize: "0.8125rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: "var(--color-success)",
                    display: "inline-block",
                  }}
                />
                <span style={{ fontWeight: 500 }}>
                  {result.rawTags.length} tags found
                </span>
                <span
                  style={{
                    color: "var(--color-text-muted)",
                  }}
                >
                  from{" "}
                  {extractDomain(result.finalUrl)}
                </span>
              </div>
              {isRedirected(result.url, result.finalUrl) && (
                <span
                  style={{
                    fontSize: "0.75rem",
                    color: "var(--color-text-muted)",
                  }}
                >
                  Redirected to{" "}
                  {extractDomain(result.finalUrl)}
                </span>
              )}
            </div>

            {/* Platform previews */}
            <section aria-label="Platform previews">
              <PreviewCard data={result} />
            </section>

            {/* Raw tags table */}
            <section aria-label="Raw meta tags">
              <TagTable tags={result.rawTags} />
            </section>
          </>
        )}

        {/* Empty state */}
        {!result && !isLoading && !error && (
          <div
            style={{
              textAlign: "center",
              padding: "4rem 2rem",
              color: "var(--color-text-muted)",
            }}
          >
            <div
              style={{
                width: 64,
                height: 64,
                margin: "0 auto 1.5rem",
                borderRadius: "var(--radius-lg)",
                background: "var(--color-bg-muted)",
                border: "2px dashed var(--color-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="28"
                height="28"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2H2v10h10V2zM22 12h-10v10h10V12zM22 2h-10v10h10V2zM12 12H2v10h10V12z" />
              </svg>
            </div>
            <h2
              style={{
                fontFamily: "var(--font-heading)",
                fontSize: "1.25rem",
                fontWeight: 600,
                color: "var(--color-text-secondary)",
                marginBottom: "0.5rem",
              }}
            >
              Analyze any website
            </h2>
            <p
              style={{
                fontSize: "0.875rem",
                maxWidth: 400,
                margin: "0 auto 1.5rem",
                lineHeight: 1.6,
              }}
            >
              Preview how your links appear on Facebook, X,
              LinkedIn, Discord, and Slack. Check Open Graph
              tags, Twitter Cards, and meta tags in one scan.
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer
        style={{
          padding: "1.5rem 2rem",
          borderTop: "1px solid var(--color-border)",
          textAlign: "center",
          fontSize: "0.75rem",
          color: "var(--color-text-muted)",
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: "0 auto",
            display: "flex",
            flexDirection: "column",
            gap: "0.5rem",
          }}
        >
          <div style={{ fontWeight: 500 }}>MetaInspector</div>
          <div>Debug Open Graph, Twitter Cards, and meta tags</div>
          <div style={{ marginTop: "0.5rem" }}>
            <a
              href="https://github.com/rezalabs/MetaInspector"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "var(--color-accent)",
                textDecoration: "none",
              }}
            >
              GitHub
            </a>
            {" · "}
            Rate limit: 30 requests/minute
          </div>
          <div
            style={{
              marginTop: "0.25rem",
              fontSize: "0.6875rem",
            }}
          >
            Created by{" "}
            <a
              href="https://rezalabs.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "var(--color-accent)",
                textDecoration: "none",
              }}
            >
              RezaLabs
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
