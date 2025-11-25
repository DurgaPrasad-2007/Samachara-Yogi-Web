import { SkeletonLoader } from '@/components/SkeletonLoader'

export default function Loading() {
  return (
    <div className="space-y-12 sm:space-y-16 lg:space-y-20">
      {/* Hero Skeleton */}
      <div className="h-32 sm:h-40 lg:h-48 bg-warm-200 rounded-3xl animate-pulse" />
      
      {/* Cards Skeleton */}
      <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
        <SkeletonLoader variant="card" count={2} />
      </div>
      
      {/* Recent Issues Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
        <SkeletonLoader variant="card" count={5} />
      </div>
    </div>
  )
}

