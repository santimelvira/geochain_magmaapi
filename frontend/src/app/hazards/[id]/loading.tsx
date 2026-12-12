import { MapSkeleton, Skeleton } from "@/components/shared/Skeletons";

export default function Loading() {
  return (
    <div role="status" aria-label="Memuat detail kejadian" aria-busy="true" className="space-y-6">
      <span className="sr-only">Memuat detail kejadian</span>
      <div className="rounded-2xl border border-blue-100 bg-white px-5 py-5 sm:px-7 sm:py-6">
        <Skeleton className="h-5 w-44 rounded-full" />
        <Skeleton className="mt-3 h-7 w-72" />
        <Skeleton className="mt-2 h-4 w-full max-w-2xl" />
      </div>
      <div className="rounded-2xl border border-blue-100 bg-white p-5">
        <Skeleton className="h-5 w-52" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
      </div>
      <div className="rounded-2xl border border-blue-100 bg-white p-5">
        <Skeleton className="h-5 w-52" />
        <MapSkeleton
          className="mt-4 h-[320px] sm:h-[400px]"
          label="Memuat peta lokasi dan area dampak"
        />
      </div>
      <div className="rounded-2xl border border-blue-100 bg-white p-5">
        <Skeleton className="h-5 w-48" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
