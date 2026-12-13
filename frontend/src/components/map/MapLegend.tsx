const LEGEND_ITEMS = [
  { label: "Gunung api", color: "bg-emerald-600", detail: "Warna mengikuti tingkat aktivitas resmi PVMBG" },
  {
    label: "Lingkaran radius putus-putus",
    color: "bg-amber-500",
    symbol: "○",
    detail: "Radius rekomendasi larangan aktivitas PVMBG (bukan lingkaran magma/abu)",
  },
  { label: "Letusan", color: "bg-red-600" },
  { label: "Gempa bumi", color: "bg-violet-600" },
  { label: "Gerakan tanah / longsor", color: "bg-amber-700", detail: "Lingkaran cokelat = zona kewaspadaan lereng" },
  { label: "Fasilitas publik (OSM)", color: "bg-sky-600", detail: "Warna marker menunjukkan tingkat proksimitas" },
  { label: "Laporan terverifikasi", color: "bg-red-700", symbol: "×" },
  { label: "Laporan belum terverifikasi", color: "bg-amber-600", symbol: "!" },
] as const;

export function MapLegend() {
  return (
    <section aria-labelledby="map-legend-title" className="rounded-xl border border-blue-100 bg-white p-4 shadow-sm shadow-blue-900/5">
      <h2 id="map-legend-title" className="text-sm font-bold text-[#101D35]">
        Legenda peta
      </h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-1">
        {LEGEND_ITEMS.map((item) => (
          <li key={item.label} className="flex items-center gap-2 text-xs text-slate-700">
            <span className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white ${item.color}`}>
              {"symbol" in item ? item.symbol : ""}
            </span>
            <span>
              <span className="font-medium">{item.label}</span>
              {"detail" in item && (
                <span className="block text-[10px] text-slate-500">{item.detail}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-blue-100/80 pt-2 text-[11px] leading-4 text-slate-500">
        Proksimitas kejadian bukan bukti kerusakan jalan. Status laporan ditampilkan terpisah.
      </p>
    </section>
  );
}
