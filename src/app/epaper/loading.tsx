import { SkeletonLoader } from '@/components/SkeletonLoader'

export default function EpaperLoading() {
  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Header Skeleton */}
      <div className="animate-fade-in">
        <div className="h-12 w-64 mb-3 bg-warm-200 rounded-lg animate-pulse" />
        <div className="h-6 w-96 bg-warm-200 rounded-lg animate-pulse" />
      </div>

      {/* Grid Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
        <SkeletonLoader variant="card" count={10} />
      </div>
    </div>
  )
}

