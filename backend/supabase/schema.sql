-- ============================================================================
-- GEOCHAIN — Skema Basis Data PostgreSQL (Supabase / Self-Hosted PostgreSQL)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor -> New Query -> Run.
-- ============================================================================

-- 1. Tabel cache persisten (Bearer Token MAGMA, feed kebencanaan, & lookup KRB)
-- Penting pada lingkungan serverless (Vercel) agar batas login 1x/jam MAGMA tidak terlampaui.
CREATE TABLE IF NOT EXISTS public.geochain_kv_cache (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_geochain_kv_cache_expires
  ON public.geochain_kv_cache (expires_at);

-- 2. Tabel laporan kondisi akses jalan (GeoTrust) beserta riwayat audit verifikasi
CREATE TABLE IF NOT EXISTS public.geochain_road_reports (
  id TEXT PRIMARY KEY,
  road_name TEXT NOT NULL,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  affected_radius_m INTEGER NOT NULL CHECK (affected_radius_m BETWEEN 50 AND 5000),
  description TEXT NOT NULL,
  reported_by JSONB NOT NULL,
  reported_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL,
  magma_context JSONB,
  audit_trail JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_geochain_road_reports_status_exp
  ON public.geochain_road_reports (status, expires_at);

CREATE INDEX IF NOT EXISTS idx_geochain_road_reports_reported_at
  ON public.geochain_road_reports (reported_at DESC);

-- 3. Tabel notifikasi & distribusi bantuan ke dinas terkait (Auto-Dispatch)
CREATE TABLE IF NOT EXISTS public.geochain_aid_dispatches (
  id TEXT PRIMARY KEY,
  dedupe_key TEXT UNIQUE NOT NULL,
  hazard_id TEXT NOT NULL,
  hazard_category TEXT NOT NULL,
  hazard_title TEXT NOT NULL,
  hazard_official_status TEXT NOT NULL,
  affected_area TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  priority TEXT NOT NULL,
  agency_code TEXT NOT NULL,
  agency_name TEXT NOT NULL,
  aid_package TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  status TEXT NOT NULL,
  auto_generated BOOLEAN NOT NULL DEFAULT TRUE,
  notified_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  webhook_delivered BOOLEAN NOT NULL DEFAULT FALSE,
  audit_trail JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_geochain_aid_dispatches_status_time
  ON public.geochain_aid_dispatches (status, notified_at DESC);

CREATE INDEX IF NOT EXISTS idx_geochain_aid_dispatches_agency
  ON public.geochain_aid_dispatches (agency_code, notified_at DESC);

-- Catatan Keamanan:
-- Backend GEOCHAIN mengakses tabel melalui koneksi server-side PostgreSQL (DATABASE_URL).
-- Jangan mengekspos tabel ini ke klien publik anonim (Supabase anon key tidak digunakan).
ALTER TABLE public.geochain_kv_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geochain_road_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geochain_aid_dispatches ENABLE ROW LEVEL SECURITY;
