"use client";

import { useState, useCallback, useRef, useEffect, FormEvent } from "react";
import { normalizeUrl, isValidUrl } from "@/lib/validators";

interface UrlInputProps {
  onSubmit: (url: string) => void;
  isLoading: boolean;
  onCancel?: () => void;
}

export default function UrlInput({
  onSubmit,
  isLoading,
  onCancel,
}: UrlInputProps) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Global keyboard shortcut: '/' focuses input (if not already in an input)
  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (
        e.key === "/" &&
        !isLoading &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoading]);

  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      setError("");

      const trimmed = value.trim();
      if (!trimmed) {
        setError("Please enter a URL");
        return;
      }

      const normalized = normalizeUrl(trimmed);
      if (!isValidUrl(normalized)) {
        setError("Enter a valid HTTP or HTTPS URL");
        return;
      }

      onSubmit(normalized);
    },
    [value, onSubmit]
  );

  const handleClear = useCallback(() => {
    setValue("");
    setError("");
    inputRef.current?.focus();
  }, []);

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        width: "100%",
      }}
    >
      <div
        style={{
          display: "flex",
          gap: "0.5rem",
          width: "100%",
        }}
      >
        <div
          style={{
            flex: 1,
            position: "relative",
          }}
        >
          <input
            ref={inputRef}
            type="text"
            inputMode="url"
            enterKeyHint="go"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError("");
            }}
            placeholder="https://example.com"
            disabled={isLoading}
            aria-label="URL to analyze (press / to focus)"
            aria-invalid={!!error}
            aria-describedby={
              error ? "url-error" : "url-hint"
            }
            style={{
              width: "100%",
              padding: "0.875rem 2.5rem 0.875rem 1rem",
              fontFamily: "var(--font-body)",
              fontSize: "1rem",
              color: "var(--color-text)",
              background: "var(--color-bg-input)",
              border: `1.5px solid ${
                error
                  ? "var(--color-error)"
                  : "var(--color-border)"
              }`,
              borderRadius: "var(--radius-md)",
              outline: "none",
              transition: "border-color var(--transition-fast)",
            }}
            onFocus={(e) => {
              if (!error) {
                e.currentTarget.style.borderColor =
                  "var(--color-border-focus)";
              }
            }}
            onBlur={(e) => {
              if (!error) {
                e.currentTarget.style.borderColor =
                  "var(--color-border)";
              }
            }}
          />
          {/* Clear button */}
          {value && !isLoading && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear input"
              style={{
                position: "absolute",
                right: "0.5rem",
                top: "50%",
                transform: "translateY(-50%)",
                padding: "0.25rem",
                fontSize: "1rem",
                lineHeight: 1,
                color: "var(--color-text-muted)",
                background: "transparent",
                border: "none",
                borderRadius: "var(--radius-sm)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "1.5rem",
                height: "1.5rem",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = "var(--color-text)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = "var(--color-text-muted)";
              }}
            >
              ×
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isLoading}
          aria-label={isLoading ? "Analyzing..." : "Analyze URL"}
          style={{
            padding: "0.875rem 1.5rem",
            fontFamily: "var(--font-body)",
            fontSize: "0.9375rem",
            fontWeight: 600,
            color: "#faf8f5",
            background: isLoading
              ? "var(--color-text-muted)"
              : "var(--color-accent)",
            border: "none",
            borderRadius: "var(--radius-md)",
            cursor: isLoading ? "not-allowed" : "pointer",
            transition: "background var(--transition-fast)",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={(e) => {
            if (!isLoading) {
              e.currentTarget.style.background =
                "var(--color-accent-hover)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isLoading) {
              e.currentTarget.style.background =
                "var(--color-accent)";
            }
          }}
        >
          {isLoading && <span className="spinner" />}
          {isLoading ? "Analyzing…" : "Analyze"}
        </button>
        {/* Cancel button shown during loading */}
        {isLoading && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel analysis"
            style={{
              padding: "0.875rem 1rem",
              fontFamily: "var(--font-body)",
              fontSize: "0.9375rem",
              fontWeight: 600,
              color: "var(--color-text)",
              background: "transparent",
              border: "1.5px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
              transition: "all var(--transition-fast)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = "var(--color-error)";
              e.currentTarget.style.color = "var(--color-error)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = "var(--color-border)";
              e.currentTarget.style.color = "var(--color-text)";
            }}
          >
            Cancel
          </button>
        )}
      </div>

      {error ? (
        <p
          id="url-error"
          role="alert"
          style={{
            color: "var(--color-error)",
            fontSize: "0.8125rem",
            fontWeight: 500,
            margin: 0,
          }}
        >
          {error}
        </p>
      ) : (
        <p
          id="url-hint"
          style={{
            color: "var(--color-text-muted)",
            fontSize: "0.8125rem",
            margin: 0,
          }}
        >
          Press / to focus · Try{" "}
          <button
            type="button"
            onClick={() => {
              const example = "https://github.com";
              setValue(example);
              onSubmit(example);
            }}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              color: "var(--color-accent)",
              textDecoration: "underline",
              cursor: "pointer",
              font: "inherit",
            }}
          >
            github.com
          </button>
          {" "}or{" "}
          <button
            type="button"
            onClick={() => {
              const example = "https://vercel.com";
              setValue(example);
              onSubmit(example);
            }}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              color: "var(--color-accent)",
              textDecoration: "underline",
              cursor: "pointer",
              font: "inherit",
            }}
          >
            vercel.com
          </button>
        </p>
      )}
    </form>
  );
}
