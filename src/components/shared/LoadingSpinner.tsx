"use client";

import { Activity, AlertCircle, RefreshCw } from "lucide-react";

export function DataLoading({ message }: { message: string }) {
  return (
    <div className="flex h-96 items-center justify-center">
      <div className="flex items-center gap-3 text-text-muted">
        <Activity size={20} className="animate-pulse text-accent-amber" />
        <span className="text-sm">{message}</span>
      </div>
    </div>
  );
}

export function DataError({
  error,
  onRetry,
}: {
  error: string;
  onRetry?: () => void;
}) {
  const isKeyMissing = error.includes("EIA_API_KEY") || error.includes("not configured");

  return (
    <div className="flex h-96 items-center justify-center">
      <div className="glass-card max-w-md p-6 text-center">
        <AlertCircle size={32} className="mx-auto mb-3 text-accent-red" />
        <h3 className="text-sm font-semibold text-text-primary">
          Data Unavailable
        </h3>
        <p className="mt-2 text-xs text-text-muted leading-relaxed">
          {error}
        </p>
        {isKeyMissing && (
          <div className="mt-4 rounded-lg border border-accent-amber/20 bg-accent-amber/5 p-3 text-left">
            <p className="text-[11px] font-semibold text-accent-amber">
              How to fix:
            </p>
            <ol className="mt-1.5 space-y-1 text-[11px] text-text-muted">
              <li>
                1. Get a free API key at{" "}
                <span className="text-accent-amber">eia.gov/opendata</span>
              </li>
              <li>
                2. Add it to <code className="text-accent-amber">src/.env.local</code>:
              </li>
              <li className="ml-4">
                <code className="text-accent-green font-mono text-[10px]">
                  EIA_API_KEY=your_key_here
                </code>
              </li>
              <li>3. Restart the dev server</li>
            </ol>
          </div>
        )}
        {onRetry && (
          <button
            onClick={onRetry}
            className="mt-4 flex items-center gap-2 mx-auto rounded-lg border border-accent-blue/30 bg-accent-blue/10 px-4 py-2 text-xs font-semibold text-accent-amber transition-all hover:bg-accent-blue/20"
          >
            <RefreshCw size={12} />
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
