import { Loader2 } from "lucide-react";

export default function Loading() {
  return (
    <section
      className="container"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="flex min-h-[40vh] items-center justify-center py-16">
        <Loader2
          size={48}
          className="animate-spin text-primary"
          aria-hidden="true"
        />
        <span className="sr-only">Loading...</span>
      </div>
    </section>
  );
}
