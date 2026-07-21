interface SkeletonMessageProps {
  role: 'user' | 'assistant'
}

export default function SkeletonMessage({ role }: SkeletonMessageProps) {
  if (role === 'user') {
    return (
      <div className="flex justify-end mb-4" aria-hidden="true">
        <div className="w-[60%] h-10 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="flex justify-start mb-4" aria-hidden="true">
      <div className="w-full space-y-2">
        <div className="w-[80%] h-4 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse" />
        <div className="w-[50%] h-4 rounded-lg bg-gray-200 dark:bg-gray-700 animate-pulse" />
      </div>
    </div>
  )
}
