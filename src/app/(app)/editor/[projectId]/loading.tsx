export default function EditorLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-24">
      <div className="border-b pb-6">
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="h-7 w-52 animate-pulse rounded bg-muted" />
            <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-28 animate-pulse rounded-lg bg-muted" />
            <div className="h-9 w-24 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>
      </div>

      <div className="mt-6 h-11 w-full animate-pulse rounded-xl bg-muted sm:w-80" />
      <div className="mt-6 h-72 w-full animate-pulse rounded-xl bg-muted" />
    </main>
  );
}
