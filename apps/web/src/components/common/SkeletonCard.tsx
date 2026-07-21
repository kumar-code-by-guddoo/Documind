interface SkeletonCardProps {
  lines?: number
  className?: string
}

export default function SkeletonCard({ lines = 3, className = '' }: SkeletonCardProps) {
  const lineWidths = ['w-full', 'w-4/5', 'w-3/5', 'w-2/3', 'w-full', 'w-4/5']

  return (
    <div
      className={`rounded-lg border border-gray-200 bg-white p-4 shadow-sm ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="h-9 w-9 rounded-lg bg-gray-200 animate-pulse shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-3/5 rounded bg-gray-200 animate-pulse" />
          <div className="h-2.5 w-2/5 rounded bg-gray-200 animate-pulse" />
        </div>
      </div>
      <div className="space-y-2">
        {Array.from({ length: Math.max(0, lines - 1) }).map((_, i) => (
          <div
            key={i}
            className={`h-3 rounded bg-gray-200 animate-pulse ${lineWidths[i % lineWidths.length]}`}
          />
        ))}
      </div>
    </div>
  )
}
