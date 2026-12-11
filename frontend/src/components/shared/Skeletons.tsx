import type { CSSProperties, ReactNode } from "react";

export function Skeleton({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span aria-hidden="true" style={style} className={`geochain-skeleton block rounded-md ${className}`} />;
}

function SkeletonPage({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className="space-y-5">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

function HeaderSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-7 w-2/3 max-w-lg" />
      <Skeleton className="h-4 w-full max-w-2xl" />
    </div>
  );
}

export function StatCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-2xl border border-blue-100/80 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="w-full space-y-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-16" />
            </div>
            <Skeleton className="h-10 w-10 shrink-0 rounded-xl" />
          </div>
          <Skeleton className="mt-4 h-3 w-4/5" />
        </div>
      ))}
    </div>
  );
}

function PanelSkeleton({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-blue-100 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {children}
    </div>
  );
}

function PanelHeadingSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-44" />
      <Skeleton className="h-3 w-3/4 max-w-sm" />
    </div>
  );
}

function MapPlaceholder({ className = "h-[360px]" }: { className?: string }) {
  return (
    <div className={`geochain-map-skeleton relative overflow-hidden rounded-xl border border-slate-200 ${className}`}>
      <div className="absolute inset-0 opacity-60">
        <Skeleton className="absolute left-[12%] top-[18%] h-1 w-[76%] rotate-[18deg] rounded-full" />
        <Skeleton className="absolute left-[8%] top-[52%] h-1 w-[84%] -rotate-[12deg] rounded-full" />
        <Skeleton className="absolute left-[34%] top-0 h-full w-1 -rotate-[8deg] rounded-full" />
        <Skeleton className="absolute left-[69%] top-0 h-full w-1 rotate-[15deg] rounded-full" />
        <Skeleton className="absolute left-[25%] top-[28%] h-3 w-3 rounded-full" />
        <Skeleton className="absolute left-[61%] top-[58%] h-3 w-3 rounded-full" />
        <Skeleton className="absolute left-[78%] top-[33%] h-3 w-3 rounded-full" />
      </div>
      <Skeleton className="absolute bottom-3 left-3 h-7 w-32 rounded-lg opacity-80" />
    </div>
  );
}

export function MapSkeleton({
  className = "h-[360px]",
  label = "Memuat peta",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div role="status" aria-label={label} aria-busy="true">
      <span className="sr-only">{label}</span>
      <MapPlaceholder className={className} />
    </div>
  );
}

function RowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="rounded-xl border border-slate-200 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="mt-3 h-3 w-4/5" />
          <Skeleton className="mt-2 h-3 w-3/5" />
        </div>
      ))}
    </div>
  );
}

function FormFieldsSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: fields }, (_, index) => (
        <div key={index} className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className={`h-10 w-full rounded-lg ${index === 2 ? "h-24" : ""}`} />
        </div>
      ))}
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <SkeletonPage label="Memuat dashboard">
      <HeaderSkeleton />
      <Skeleton className="h-12 w-full rounded-xl" />
      <StatCardsSkeleton />
      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1.55fr)_minmax(340px,0.9fr)]">
        <PanelSkeleton>
          <PanelHeadingSkeleton />
          <div className="mt-4"><MapPlaceholder /></div>
        </PanelSkeleton>
        <PanelSkeleton>
          <PanelHeadingSkeleton />
          <div className="mt-4"><RowsSkeleton rows={3} /></div>
        </PanelSkeleton>
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.25fr)_minmax(320px,0.75fr)]">
        <PanelSkeleton><RowsSkeleton rows={4} /></PanelSkeleton>
        <PanelSkeleton>
          <PanelHeadingSkeleton />
          <div className="mt-4 grid grid-cols-2 gap-3">
            {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-20 rounded-xl" />)}
          </div>
        </PanelSkeleton>
      </div>
    </SkeletonPage>
  );
}

export function MapPageSkeleton() {
  return (
    <SkeletonPage label="Memuat Disaster Map">
      <HeaderSkeleton />
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-3"><MapPlaceholder className="h-[58vh] min-h-[420px] max-h-[760px]" /><Skeleton className="h-3 w-4/5" /></div>
        <div className="space-y-4">
          <PanelSkeleton><PanelHeadingSkeleton /><div className="mt-4"><RowsSkeleton rows={3} /></div></PanelSkeleton>
          <PanelSkeleton><PanelHeadingSkeleton /><div className="mt-4"><FormFieldsSkeleton fields={4} /></div></PanelSkeleton>
          <PanelSkeleton><RowsSkeleton rows={2} /></PanelSkeleton>
        </div>
      </div>
    </SkeletonPage>
  );
}

export function GeoRouteSkeleton() {
  return (
    <SkeletonPage label="Memuat GeoRoute">
      <HeaderSkeleton />
      <Skeleton className="h-10 w-full max-w-xl rounded-xl" />
      <div className="grid gap-5 lg:grid-cols-12">
        <PanelSkeleton className="lg:col-span-4"><FormFieldsSkeleton fields={6} /></PanelSkeleton>
        <MapPlaceholder className="h-[510px] lg:col-span-8" />
      </div>
      <PanelSkeleton>
        <PanelHeadingSkeleton />
        <div className="mt-4 grid gap-4 md:grid-cols-2"><RowsSkeleton rows={2} /></div>
      </PanelSkeleton>
    </SkeletonPage>
  );
}

export function InfrastructureSkeleton() {
  return (
    <SkeletonPage label="Memuat infrastruktur">
      <HeaderSkeleton />
      <Skeleton className="h-12 w-full rounded-xl" />
      <MapPlaceholder className="h-[380px]" />
      <div className="flex flex-wrap gap-2"><Skeleton className="h-8 w-28 rounded-xl" /><Skeleton className="h-8 w-36 rounded-xl" /><Skeleton className="h-8 w-32 rounded-xl" /><Skeleton className="h-9 w-full sm:ml-auto sm:w-64" /></div>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => <PanelSkeleton key={index}><RowsSkeleton rows={1} /><Skeleton className="mt-4 h-8 w-full rounded-lg" /></PanelSkeleton>)}
      </div>
    </SkeletonPage>
  );
}

export function SettingsSkeleton() {
  return (
    <SkeletonPage label="Memuat pengaturan">
      <HeaderSkeleton />
      <PanelSkeleton>
        <PanelHeadingSkeleton />
        <div className="mt-5 space-y-3">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
      </PanelSkeleton>
      <PanelSkeleton>
        <PanelHeadingSkeleton />
        <div className="mt-5">
          <div className="flex gap-4 border-b border-slate-200 py-2">
            {["w-32", "w-16", "w-40", "w-20"].map((width) => <Skeleton key={width} className={`h-3 ${width}`} />)}
          </div>
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="flex gap-4 border-b border-slate-100 py-3">
              <Skeleton className="h-3 w-1/4" />
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-2/5" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      </PanelSkeleton>
    </SkeletonPage>
  );
}

export function HazardsSkeleton() {
  return (
    <SkeletonPage label="Memuat data bencana">
      <HeaderSkeleton />
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="flex flex-wrap gap-2"><Skeleton className="h-9 w-36 rounded-lg" /><Skeleton className="h-9 w-32 rounded-lg" /><Skeleton className="h-9 w-32 rounded-lg" /><Skeleton className="h-9 w-64 rounded-lg" /></div>
      <div className="grid gap-3 md:grid-cols-2"><RowsSkeleton rows={2} /><RowsSkeleton rows={2} /></div>
    </SkeletonPage>
  );
}

export function VerificationSkeleton() {
  return (
    <SkeletonPage label="Memuat laporan verifikasi">
      <HeaderSkeleton />
      <Skeleton className="h-12 w-full rounded-xl" />
      <div className="flex flex-wrap gap-2">{Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-9 w-36 rounded-xl" />)}</div>
      <RowsSkeleton rows={4} />
    </SkeletonPage>
  );
}

export function ReportFormSkeleton() {
  return (
    <SkeletonPage label="Memuat formulir GeoTrust">
      <HeaderSkeleton />
      <div className="grid gap-5 lg:grid-cols-12">
        <PanelSkeleton className="lg:col-span-6"><FormFieldsSkeleton fields={6} /></PanelSkeleton>
        <PanelSkeleton className="lg:col-span-6"><PanelHeadingSkeleton /><div className="mt-4"><RowsSkeleton rows={4} /></div></PanelSkeleton>
      </div>
    </SkeletonPage>
  );
}

export function LoginSkeleton() {
  return (
    <div role="status" aria-label="Memuat halaman login" aria-busy="true" className="mx-auto grid max-w-4xl gap-6 py-4 lg:grid-cols-5">
      <span className="sr-only">Memuat informasi peran dan formulir login</span>
      <div className="space-y-4 rounded-2xl bg-[#172B4D] p-6 lg:col-span-2">
        <Skeleton className="geochain-skeleton--dark h-6 w-40" />
        <Skeleton className="geochain-skeleton--dark h-7 w-4/5" />
        <Skeleton className="geochain-skeleton--dark h-16 w-full" />
        <Skeleton className="geochain-skeleton--dark h-20 w-full" />
        <Skeleton className="geochain-skeleton--dark h-20 w-full" />
      </div>
      <PanelSkeleton className="space-y-5 lg:col-span-3">
        <Skeleton className="h-6 w-48" />
        <FormFieldsSkeleton fields={2} />
      </PanelSkeleton>
    </div>
  );
}

export function RouteResultsSkeleton() {
  return (
    <div role="status" aria-label="Memuat perbandingan rute" aria-busy="true" className="space-y-4">
      <span className="sr-only">Memuat ringkasan jarak, estimasi waktu, dan alternatif rute</span>
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-64" />
        <Skeleton className="h-3 w-48" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((item) => (
          <PanelSkeleton key={item}>
            <Skeleton className="h-6 w-48 rounded-full" />
            <Skeleton className="mt-4 h-4 w-3/5" />
            <div className="mt-3 flex gap-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-5 w-28" />
            </div>
            <Skeleton className="mt-4 h-3 w-full" />
            <Skeleton className="mt-2 h-3 w-4/5" />
          </PanelSkeleton>
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Memuat daftar" aria-busy="true">
      <span className="sr-only">Memuat daftar</span>
      <RowsSkeleton rows={rows} />
    </div>
  );
}

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-label="Memuat kartu" aria-busy="true">
      <span className="sr-only">Memuat kartu</span>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => <PanelSkeleton key={index}><RowsSkeleton rows={1} /></PanelSkeleton>)}
      </div>
    </div>
  );
}

export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return <FormFieldsSkeleton fields={fields} />;
}

export function ChartSkeleton() {
  return (
    <div className="flex h-56 items-end gap-3 rounded-xl border border-slate-200 bg-white p-4" aria-hidden="true">
      {[45, 70, 55, 85, 62, 92, 48, 73].map((height, index) => (
        <Skeleton key={index} className="flex-1 rounded-t-md rounded-b-none" style={{ height: `${height}%` }} />
      ))}
    </div>
  );
}
