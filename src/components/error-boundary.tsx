"use client";

import { Component, ReactNode } from "react";

/** Stack traces expose internals, so only development builds render them. */
const SHOW_STACK_TRACE = process.env.NODE_ENV !== "production";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            padding: "2rem",
            textAlign: "center",
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            fontFamily: "var(--font-body)",
          }}
        >
          <div
            style={{
              fontSize: "2.5rem",
              lineHeight: 1,
            }}
          >
            ⚠️
          </div>
          <h2
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: "1.25rem",
              fontWeight: 600,
              color: "var(--color-text)",
            }}
          >
            Something went wrong
          </h2>
          <p
            style={{
              fontSize: "0.875rem",
              color: "var(--color-text-secondary)",
              maxWidth: 400,
              lineHeight: 1.6,
              marginBottom: "0.5rem",
            }}
          >
            An unexpected error occurred while rendering this page.
          </p>
          {this.state.error && (
            <details
              style={{
                fontSize: "0.75rem",
                color: "var(--color-text-muted)",
                maxWidth: 400,
                textAlign: "left",
                marginBottom: "1rem",
              }}
            >
              <summary style={{ cursor: "pointer" }}>Error details</summary>
              <pre
                style={{
                  marginTop: "0.5rem",
                  padding: "0.5rem",
                  background: "var(--color-bg-muted)",
                  borderRadius: "var(--radius-sm)",
                  overflow: "auto",
                  whiteSpace: "pre-wrap",
                  wordBreak: "break-word",
                }}
              >
                {this.state.error.message}
                {SHOW_STACK_TRACE && this.state.error.stack && (
                  <>
                    {"\n\n"}
                    {this.state.error.stack}
                  </>
                )}
              </pre>
            </details>
          )}
          <button
            onClick={this.handleReset}
            style={{
              padding: "0.625rem 1.25rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              fontFamily: "var(--font-body)",
              color: "#faf8f5",
              background: "var(--color-accent)",
              border: "none",
              borderRadius: "var(--radius-md)",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
