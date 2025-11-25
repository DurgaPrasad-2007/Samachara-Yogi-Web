import { SkeletonLoader } from '@/components/SkeletonLoader'

export default function MagazineLoading() {
  return (
    <div className="space-y-10 sm:space-y-12">
      {/* Header Skeleton */}
      <div className="animate-fade-in">
        <div className="h-12 w-64 mb-3 bg-warm-200 rounded-lg animate-pulse" />
        <div className="h-6 w-96 bg-warm-200 rounded-lg animate-pulse" />
      </div>

      {/* Grid Skeleton */}
      <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
        <SkeletonLoader variant="card" count={8} />
      </div>
    </div>
  )
}

