import { SkeletonLoader } from '@/components/SkeletonLoader'

export default function Loading() {
  return (
    <div className="space-y-10 sm:space-y-14 lg:space-y-16">
      {/* Asymmetric Editorial Hero Skeleton */}
      <div className="rounded-2xl sm:rounded-3xl border border-warm-200 bg-surface-warm p-5 sm:p-8 lg:p-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="h-7 w-48 bg-warm-200 rounded-full animate-pulse" />
            <div className="h-12 w-3/4 bg-warm-200 rounded-xl animate-pulse" />
            <div className="h-16 w-full bg-warm-200 rounded-xl animate-pulse" />
            <div className="flex gap-3 pt-2">
              <div className="h-11 w-36 bg-warm-200 rounded-full animate-pulse" />
              <div className="h-11 w-36 bg-warm-200 rounded-full animate-pulse" />
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[3/2] bg-warm-200 rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>

      {/* Featured Editions 7/5 Asymmetric Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
        <div className="lg:col-span-7">
          <SkeletonLoader variant="card" count={1} />
        </div>
        <div className="lg:col-span-5">
          <SkeletonLoader variant="card" count={1} />
        </div>
      </div>

      {/* Search Archive & Verification 2-Col Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="h-44 bg-warm-200 rounded-2xl animate-pulse" />
        <div className="h-44 bg-warm-200 rounded-2xl animate-pulse" />
      </div>

      {/* Recent Issues 5-Col Skeleton */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 sm:gap-5">
        <SkeletonLoader variant="grid" count={5} />
      </div>
    </div>
  )
}
