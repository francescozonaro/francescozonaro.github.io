// Pulsing placeholder block for content that is still loading.
export function Skeleton({ className = "" }) {
  return <div className={`animate-pulse rounded bg-primary/10 ${className}`} />;
}
