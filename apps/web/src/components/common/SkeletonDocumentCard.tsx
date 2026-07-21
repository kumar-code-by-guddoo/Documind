export default function SkeletonDocumentCard() {
  return (
    <div
      className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3">
        {/* File icon placeholder */}
        <div className="h-9 w-9 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse shrink-0" />

        <div className="flex-1 min-w-0 space-y-2">
          {/* Title line */}
          <div className="h-3.5 w-3/5 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
          {/* Subtitle line */}
          <div className="h-2.5 w-2/5 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
          {/* Badge placeholder */}
          <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse mt-1" />
        </div>
      </div>
    </div>
  )
}
