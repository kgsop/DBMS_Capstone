export default function LoadingState({ label = 'Loading your finances…' }) {
  return (
    <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-muted" role="status">
      <span className="spinner" />
      {label}
    </div>
  );
}
