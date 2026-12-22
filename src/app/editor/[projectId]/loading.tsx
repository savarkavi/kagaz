export default function EditorLoading() {
  return (
    <div className="flex min-h-svh w-full">
      <aside className="hidden w-[29rem] shrink-0 flex-col border-r bg-background p-4 md:flex">
        <div className="space-y-3 border-b pb-4">
          <div className="flex items-center justify-between">
            <div className="h-4 w-28 animate-pulse rounded bg-muted" />
            <div className="size-7 animate-pulse rounded-full bg-muted" />
          </div>
          <div className="h-6 w-48 animate-pulse rounded bg-muted" />
          <div className="h-4 w-36 animate-pulse rounded bg-muted" />
          <div className="flex gap-2 pt-1">
            <div className="h-8 flex-1 animate-pulse rounded-lg bg-muted" />
            <div className="h-8 flex-1 animate-pulse rounded-lg bg-muted" />
          </div>
        </div>

        <div className="mt-4 h-10 w-full animate-pulse rounded-xl bg-muted" />
        <div className="mt-4 h-72 w-full animate-pulse rounded-xl bg-muted" />
      </aside>

      <main className="flex flex-1 flex-col bg-muted/20">
        <div className="h-12 border-b bg-muted/30" />
        <div className="flex-1 bg-[#1B1B1B]" />
      </main>
    </div>
  );
}
