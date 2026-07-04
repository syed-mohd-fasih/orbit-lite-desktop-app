import { Loader2, TriangleAlert } from "lucide-react";
import type { AsyncState } from "@/hooks/useAsync";
import { EmptyState } from "./EmptyState";

interface AsyncBoundaryProps<T> {
  state: AsyncState<T>;
  // Treat this data as "empty" -> show EmptyState instead of children.
  isEmpty?: (data: T) => boolean;
  emptyMessage?: string;
  children: (data: T) => React.ReactNode;
}

// One place to handle the four states every data screen has: loading, error,
// empty, ready. Keeps pages focused on their actual content.
export function AsyncBoundary<T>({
  state,
  isEmpty,
  emptyMessage,
  children,
}: AsyncBoundaryProps<T>) {
  if (state.loading) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2 className="size-6 animate-spin" />
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-danger/40 py-16 text-center">
        <TriangleAlert className="size-8 text-danger" strokeWidth={1.5} />
        <p className="max-w-md text-sm text-muted-foreground">{state.error}</p>
      </div>
    );
  }

  const data = state.data as T;
  if (isEmpty?.(data)) {
    return <EmptyState message={emptyMessage} />;
  }

  return <>{children(data)}</>;
}
