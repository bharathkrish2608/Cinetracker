export function Loading({ label = "Checking service" }: { label?: string }) {
  return (
    <span className="loading" role="status" aria-live="polite">
      <span className="loading__dot" aria-hidden="true" />
      {label}
    </span>
  );
}
