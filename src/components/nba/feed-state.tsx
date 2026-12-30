import { CircleAlert, RefreshCw } from "lucide-react";

export function FeedLoading() {
  return (
    <div className="feed-loading" role="status" aria-label="Loading NBA data">
      <div className="skeleton-line" /><div className="skeleton-card" /><div className="skeleton-card" />
      <span className="sr-only">Loading NBA data</span>
    </div>
  );
}

export function FeedNotice({ error, stale, retry }: { error?: string; stale?: boolean; retry: () => void }) {
  if (!error && !stale) return null;
  return (
    <div className="feed-notice" role="status">
      <CircleAlert size={18} />
      <span>{error ?? "Showing the last available data while the feed is unavailable."}</span>
      <button type="button" onClick={retry}><RefreshCw size={14} /> Retry</button>
    </div>
  );
}
