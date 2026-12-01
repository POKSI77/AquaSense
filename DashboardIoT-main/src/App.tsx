import { useState, useEffect, useMemo, type ReactNode } from 'react'
import { limitToLast, onValue, query, ref, remove, set } from 'firebase/database'
import { AQUASENSE_ROOT, db } from './lib/firebase'

type IconName =
  | 'overview'
  | 'water'
  | 'rain'
  | 'prediction'
  | 'warning'
  | 'history'
  | 'device'
  | 'settings'
  | 'bell'
  | 'menu'
  | 'close'
  | 'chevron'
  | 'activity'
  | 'wifi'
  | 'sensor'
  | 'clock'
  | 'trending'
  | 'shield'

const paths: Record<IconName, ReactNode> = {
  overview: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
  water: <><path d="M12 2.7S5.3 10.2 5.3 15.4a6.7 6.7 0 0 0 13.4 0C18.7 10.2 12 2.7 12 2.7Z" /><path d="M9 16.2c.4 1.3 1.4 2.1 2.8 2.3" /></>,
  rain: <><path d="M16 13a4 4 0 1 0-7.7-1.5A3.5 3.5 0 0 0 8.5 18H17a2.5 2.5 0 0 0 0-5Z" /><path d="m8 21 1-1.5m4 1.5 1-1.5m4 1.5 1-1.5" /></>,
  prediction: <><path d="M4 19V9m5 10V5m5 14v-7m5 7V3" /><path d="m3 13 6-4 5 3 6-7" /></>,
  warning: <><path d="M10.3 3.9 2.5 17.3a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></>,
  history: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5m4-1v5l3 2" /></>,
  device: <><rect x="5" y="2" width="14" height="20" rx="3" /><path d="M9 6h6M10 18h4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  chevron: <path d="m9 18 6-6-6-6" />,
  activity: <path d="M3 12h4l2.5-7 4.5 14 2.5-7H21" />,
  wifi: <><path d="M5 12.6a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" /><circle cx="12" cy="20" r=".8" fill="currentColor" stroke="none" /></>,
  sensor: <><circle cx="12" cy="12" r="2" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4m8.4 0a6 6 0 0 0 0-8.4M4.9 4.9a10 10 0 0 0 0 14.2m14.2 0a10 10 0 0 0 0-14.2" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  trending: <><path d="m3 17 6-6 4 4 8-9" /><path d="M15 6h6v6" /></>,
  shield: <><path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z" /><path d="m9 12 2 2 4-4" /></>,
}

function Icon({ name, className = 'h-5 w-5' }: { name: IconName; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

interface TelemetryRecord {
  id?: string
  sesi_uji: number
  created_at: string
  timestamp?: number
  waktu_uji_s: number
  mode_jaringan: string
  hujan: string
  rain_adc?: number
  rain_index?: number
  rain_category?: string
  suhu_c: number
  kelembapan_persen: number
  tinggi_cm: number
  kapasitas_persen: number
  laju_cm_s: number
  eta_detik: number
  status_eta: string
  status_statis_80: string
}

interface EvaluasiData {
  sesi_uji: number
  total_sampel?: number
  tinggi_maks_cm?: number
  waktu_trigger_eta_s?: number | null
  status_trigger_eta?: string | null
  waktu_trigger_statis_80_s?: number | null
  selisih_lead_time_s?: number | null
  message?: string
}

type PageKey = 'overview' | 'monitoring' | 'prediction' | 'history' | 'devices' | 'about'

const navigation: { id: PageKey; label: string; icon: IconName }[] = [
  { id: 'overview', label: 'Overview', icon: 'overview' },
  { id: 'monitoring', label: 'Monitoring', icon: 'activity' },
  { id: 'prediction', label: 'Estimasi ETA & Alert', icon: 'warning' },
  { id: 'history', label: 'Riwayat & Analitik', icon: 'history' },
  { id: 'devices', label: 'Perangkat', icon: 'device' },
  { id: 'about', label: 'About Us', icon: 'shield' },
]

function formatEta(etaDetik: number): string {
  if (!Number.isFinite(etaDetik) || etaDetik >= 999) return 'Stabil (---)'
  if (etaDetik <= 0) return '0 detik'
  return `${Math.round(etaDetik)} detik`
}

function formatTimeOnly(isoString?: string): string {
  if (!isoString) return '--:--:--'
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return isoString
  return d.toLocaleTimeString('id-ID', { hour12: false })
}

function getStatusBadgeStyle(status: string): string {
  switch (status) {
    case 'AWAS':
      return 'bg-rose-100 text-rose-700 border-rose-200'
    case 'SIAGA':
      return 'bg-orange-100 text-orange-700 border-orange-200'
    case 'WASPADA':
      return 'bg-amber-100 text-amber-700 border-amber-200'
    default:
      return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
}

function getRainInfo(data: TelemetryRecord) {
  const index = data.rain_index ?? (data.hujan === 'HUJAN' ? 60 : 0)
  const adc = data.rain_adc ?? (data.hujan === 'HUJAN' ? 2400 : 4095)
  const category =
    data.rain_category ??
    (index >= 75
      ? 'Hujan Deras'
      : index >= 45
        ? 'Hujan Sedang'
        : index >= 20
          ? 'Hujan Ringan'
          : 'Tidak Hujan')
  return { index, adc, category }
}

function Sidebar({
  open,
  active,
  onNavigate,
  onClose,
  deviceStatus,
  sesiUji,
  hasAlert,
}: {
  open: boolean
  active: PageKey
  onNavigate: (page: PageKey) => void
  onClose: () => void
  deviceStatus: string
  sesiUji: number
  hasAlert: boolean
}) {
  const isOnline = deviceStatus === 'LIVE'
  return <>
    {open && <button aria-label="Tutup menu" className="fixed inset-0 z-30 bg-slate-950/30 backdrop-blur-sm lg:hidden" onClick={onClose} />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[86vw] max-w-[264px] flex-col border-r border-white/5 bg-[#071739] text-white shadow-2xl shadow-slate-900/10 transition-transform duration-300 lg:w-[264px] lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex h-[70px] items-center justify-between px-5 sm:h-[82px] sm:px-7">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-[#4B6382] to-[#071739] text-white shadow-lg shadow-[#A4B5C4]/30"><Icon name="water" className="h-5 w-5" /></div>
          <div><p className="text-[19px] font-extrabold tracking-tight text-white">AquaSense</p><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Smart Monitoring • ETA</p></div>
        </div>
        <button className="text-slate-400 lg:hidden" onClick={onClose}><Icon name="close" /></button>
      </div>
      <nav className="flex-1 px-4 pt-4">
        <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-slate-500">Menu Utama</p>
        <div className="space-y-1">
          {navigation.map((item) => <button key={item.id} onClick={() => { onNavigate(item.id); onClose() }} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold transition ${active === item.id ? 'bg-white/10 text-[#CDD5DB] shadow-inner shadow-white/5' : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'}`}>
            <Icon name={item.icon} className={`h-[18px] w-[18px] ${active === item.id ? 'text-[#A4B5C4]' : 'text-slate-500 group-hover:text-slate-300'}`} /><span className="flex-1">{item.label}</span>{item.id === 'prediction' && hasAlert && <span className="h-2 w-2 rounded-full bg-rose-400 ring-4 ring-rose-400/20" />}
          </button>)}
        </div>
      </nav>
      <div className="m-4 rounded-2xl border border-white/10 bg-white/[.045] p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-[#CDD5DB]"><Icon name="device" className="h-4 w-4" /></span>
          <span className={`flex items-center gap-1.5 text-[10px] font-bold ${isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
            <i className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-rose-400'}`} /> {isOnline ? 'LIVE' : 'OFFLINE'}
          </span>
        </div>
        <p className="text-xs font-bold text-slate-100">ESP32 — Saluran Uji</p>
        <p className="mt-1 text-[10px] text-slate-400">
          {isOnline ? `Sesi Uji #${sesiUji} • Firebase Live` : 'Mode Peringatan Lokal Aktif'}
        </p>
      </div>
    </aside>
  </>
}

const metricSurfaces: Record<IconName, { background: string; border: string; accent: string }> = {
  water: { background: '#e3e9ed', border: '#c4d0d8', accent: '#2F80ED' },
  activity: { background: '#ebe6df', border: '#d9cbbc', accent: '#F59E0B' },
  rain: { background: '#eee3d8', border: '#ddc9b4', accent: '#8B5CF6' },
  warning: { background: '#e4e8e5', border: '#cbd5cf', accent: '#10B981' },
  prediction: { background: '#dfe6eb', border: '#bdcad4', accent: '#3B82F6' },
  clock: { background: '#ece1d6', border: '#dcc7b2', accent: '#F97316' },
  sensor: { background: '#e2e7e6', border: '#c5d0cd', accent: '#06B6D4' },
  trending: { background: '#eadfd5', border: '#dac5b2', accent: '#EF4444' },
  overview: { background: '#e5e9ec', border: '#c8d1d8', accent: '#6366F1' },
  device: { background: '#e1e6ea', border: '#c2cdd5', accent: '#0EA5E9' },
  history: { background: '#e9e3dc', border: '#d7c9ba', accent: '#F59E0B' },
  shield: { background: '#e3e8e4', border: '#c8d2cb', accent: '#10B981' },
  wifi: { background: '#e2e8eb', border: '#c3ced5', accent: '#06B6D4' },
  settings: { background: '#e5e7e8', border: '#cbd0d3', accent: '#667785' },
  bell: { background: '#ebe3dc', border: '#d8c8ba', accent: '#A68868' },
  menu: { background: '#e5e9ec', border: '#c8d1d8', accent: '#4B6382' },
  close: { background: '#e5e9ec', border: '#c8d1d8', accent: '#4B6382' },
  chevron: { background: '#e5e9ec', border: '#c8d1d8', accent: '#4B6382' },
}

function MetricCard({ icon, color, label, value, unit, footer }: { icon: IconName; color: string; label: string; value: string; unit: string; footer: ReactNode }) {
  const surface = metricSurfaces[icon]
  return <div className="card relative overflow-hidden p-4 sm:p-5" style={{ backgroundColor: surface.background, borderColor: surface.border }}>
    <span className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: surface.accent, boxShadow: `0 0 12px ${surface.accent}80` }} />
    <div className="mb-5 flex items-start justify-between">
      <div className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon name={icon} className="h-5 w-5" /></div>
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">LIVE</span>
    </div>
    <p className="mb-1 text-xs font-semibold text-slate-400">{label}</p>
    <div className="flex items-end gap-1.5"><strong className="text-[28px] font-extrabold tracking-tight text-slate-900">{value}</strong><span className="mb-1 text-xs font-bold text-slate-400">{unit}</span></div>
    <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-slate-500">{footer}</div>
  </div>
}

function buildPolyline(values: number[], maxVal: number): string {
  if (values.length === 0) return '0,125 552,125'
  if (values.length === 1) {
    const y = 125 - (Math.min(Math.max(values[0], 0), maxVal) / maxVal) * 120
    return `0,${y.toFixed(1)} 552,${y.toFixed(1)}`
  }
  return values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * 552
      const y = 125 - (Math.min(Math.max(v, 0), maxVal) / maxVal) * 120
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}

function MainChart({ history }: { history: TelemetryRecord[] }) {
  const [sampleCount, setSampleCount] = useState(60)
  const slice = history.slice(-sampleCount)
  const waterLine = buildPolyline(slice.map(r => r.tinggi_cm), 9)
  const lastWaterY = slice.length > 0
    ? 125 - (Math.min(Math.max(slice[slice.length - 1].tinggi_cm, 0), 9) / 9) * 120
    : 125

  const startLabel = slice[0] ? `${slice[0].waktu_uji_s.toFixed(0)}s` : '0s'
  const midLabel = slice[Math.floor(slice.length / 2)] ? `${slice[Math.floor(slice.length / 2)].waktu_uji_s.toFixed(0)}s` : '-'
  const endLabel = slice[slice.length - 1] ? `${slice[slice.length - 1].waktu_uji_s.toFixed(0)}s` : 'Live'

  return <section className="card min-w-0 p-4 sm:p-6 md:col-span-2">
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="section-title">Tren Ketinggian Air & Batas Ambang</h2><p className="mt-1 text-xs text-slate-400">Grafik real-time dari Firebase ({slice.length} sampel terbaru)</p></div>
      <div className="flex w-full overflow-x-auto rounded-lg bg-slate-100 p-1 sm:w-auto">
        {[20, 40, 60, 100].map(n => <button key={n} onClick={() => setSampleCount(n)} className={`shrink-0 flex-1 whitespace-nowrap rounded-md px-2 py-1.5 text-[10px] font-bold transition sm:px-3 ${sampleCount === n ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>{n} Data</button>)}
      </div>
    </div>
    <div className="mb-4 flex gap-5 text-[10px] font-semibold text-slate-500">
      <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#2F80ED] shadow-[0_0_8px_#2F80ED]" /> Tinggi Air (0–9 cm)</span>
      <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#F59E0B] shadow-[0_0_8px_#F59E0B]" /> Batas Statis 80% (7.2 cm)</span>
    </div>
    <div className="relative h-[220px] w-full pl-9">
      <div className="absolute inset-y-0 left-0 flex flex-col justify-between pb-6 text-[9px] font-medium text-slate-400"><span>9cm</span><span>6.75</span><span>4.5cm</span><span>2.25</span><span>0cm</span></div>
      <div className="relative h-[194px] overflow-hidden">
        {[0, 1, 2, 3, 4].map(i => <div key={i} className="absolute left-0 right-0 border-t border-dashed border-slate-200/70" style={{ top: `${i * 25}%` }} />)}
        <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 552 130" preserveAspectRatio="none">
          <defs><linearGradient id="waterFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2F80ED" stopOpacity=".24" /><stop offset="1" stopColor="#2F80ED" stopOpacity="0" /></linearGradient></defs>
          <polygon points={`${waterLine} 552,130 0,130`} fill="url(#waterFill)" />
          <polyline points="0,29 552,29" fill="none" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          <polyline points={waterLine} fill="none" stroke="#2F80ED" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
          <circle cx="552" cy={lastWaterY} r="4" fill="#f1eeea" stroke="#2F80ED" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="flex justify-between pr-1 text-[9px] font-medium text-slate-400"><span>t = {startLabel}</span><span>t = {midLabel}</span><span>t = {endLabel}</span></div>
    </div>
  </section>
}

function WaterGauge({ data }: { data: TelemetryRecord }) {
  const fillPct = Math.min(100, Math.max(0, Math.round(data.kapasitas_persen)))
  return <section className="card p-5 sm:p-6">
    <div className="flex items-center justify-between">
      <div><h2 className="section-title">Kapasitas Saluran</h2><p className="mt-1 text-xs text-slate-400">Wadah uji maksimal 9 cm</p></div>
      <span className={`rounded-full border px-2.5 py-1 text-[9px] font-extrabold ${getStatusBadgeStyle(data.status_eta)}`}>{data.status_eta}</span>
    </div>
    <div className="mt-6 flex items-center justify-center gap-7">
      <div className="relative h-40 w-[92px] overflow-hidden rounded-[26px] border-[5px] border-slate-100 bg-slate-50 shadow-inner">
        <div className="water-fill absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2563EB] to-[#22D3EE] transition-all duration-500" style={{ height: `${fillPct}%` }}><div className="wave" /></div>
        <div className="absolute inset-0 grid place-items-center"><div className="rounded-xl bg-white/90 px-2.5 py-1.5 text-center shadow-sm backdrop-blur"><b className="text-lg text-slate-900">{fillPct}</b><span className="text-[10px] font-bold text-slate-400">%</span></div></div>
      </div>
      <div className="space-y-4">
        <div><p className="text-[10px] font-semibold text-slate-400">Ketinggian saat ini</p><p className="mt-1 text-lg font-extrabold text-slate-800">{data.tinggi_cm.toFixed(1)} <span className="text-[10px] text-slate-400">cm</span></p></div>
        <div><p className="text-[10px] font-semibold text-slate-400">Ambang statis (80%)</p><p className="mt-1 text-sm font-bold text-amber-500">7.2 <span className="text-[10px] text-slate-400">cm</span></p></div>
        <div><p className="text-[10px] font-semibold text-slate-400">Batas luapan (100%)</p><p className="mt-1 text-sm font-bold text-rose-500">9.0 <span className="text-[10px] text-slate-400">cm</span></p></div>
      </div>
    </div>
  </section>
}

function Prediction({ data, evaluasi }: { data: TelemetryRecord; evaluasi: EvaluasiData | null }) {
  const fillPct = Math.min(100, Math.max(0, data.kapasitas_persen))
  return <section className="dark-panel overflow-hidden rounded-2xl bg-gradient-to-br from-[#172e4d] to-[#071739] p-5 text-white shadow-lg shadow-[#071739]/10 sm:p-6 md:col-span-2">
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-[#CDD5DB]"><Icon name="prediction" /></div>
        <div>
          <div className="mb-1.5 flex items-center gap-2"><h2 className="text-sm font-bold">Estimasi Waktu Luapan (ETA)</h2><span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[9px] font-bold text-emerald-300">ALGORITMA EMA AKTIF</span></div>
          <p className="max-w-md text-[11px] leading-relaxed text-slate-300">
            {evaluasi?.selisih_lead_time_s != null
              ? `Peringatan ETA muncul ${evaluasi.selisih_lead_time_s} detik lebih cepat dibanding ambang statis 80%.`
              : 'Menghitung sisa waktu menuju batas luapan 9 cm berdasarkan laju kenaikan air real-time.'}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-7 border-t border-white/10 pt-4 sm:border-l sm:border-t-0 sm:pl-7 sm:pt-0">
        <div><p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Laju Kenaikan</p><p className="mt-1 text-xl font-extrabold">{data.laju_cm_s >= 0 ? '+' : ''}{data.laju_cm_s.toFixed(2)} <span className="text-[10px] text-slate-400">cm/s</span></p></div>
        <div><p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Estimasi Luapan</p><p className="mt-1 text-xl font-extrabold text-[#CDD5DB]">{formatEta(data.eta_detik)}</p></div>
      </div>
    </div>
    <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#22D3EE] to-[#3B82F6] shadow-[0_0_10px_#22D3EE] transition-all duration-500" style={{ width: `${fillPct}%` }} /></div>
    <div className="mt-2 flex justify-between text-[9px] font-medium text-slate-400"><span>Level saat ini: {data.tinggi_cm.toFixed(1)} cm</span><span>Batas luapan 9.0 cm</span></div>
  </section>
}

const pageMeta: Record<PageKey, { title: string; subtitle: string }> = {
  overview: { title: 'Dashboard Overview', subtitle: 'Pantau ketinggian air, ETA luapan, dan status jaringan secara real-time' },
  monitoring: { title: 'Monitoring Sensor', subtitle: 'Data langsung dari HC-SR04, DHT22, dan Sensor Hujan' },
  prediction: { title: 'Estimasi ETA & Peringatan', subtitle: 'Evaluasi waktu luapan & perbandingan terhadap ambang statis 80%' },
  history: { title: 'Riwayat & Analitik', subtitle: 'Rekaman data sesi pengujian dari Firebase Realtime Database' },
  devices: { title: 'Perangkat & Ketahanan Jaringan', subtitle: 'Diagnostik ESP32, MQTT, serta mode peringatan lokal offline' },
  about: { title: 'Tentang Kami & Proyek', subtitle: 'Profil Kelompok 3 dan informasi sistem AquaSense' },
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0"><p className="mb-1 text-[10px] font-bold uppercase tracking-[.15em] text-[#4B6382] sm:text-[11px]">{eyebrow}</p><h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">{title}</h2><p className="mt-1.5 max-w-2xl text-[11px] leading-relaxed text-slate-400 sm:text-xs">{description}</p></div>
    {action}
  </div>
}

function GraphCard({ title, subtitle, values, maxVal, unitLabel, secondaryValues, secondaryMax, secondaryLabel }: {
  title: string
  subtitle: string
  values: number[]
  maxVal: number
  unitLabel: string
  secondaryValues?: number[]
  secondaryMax?: number
  secondaryLabel?: string
}) {
  const primaryPoints = buildPolyline(values, maxVal)
  const secondaryPoints = secondaryValues && secondaryMax ? buildPolyline(secondaryValues, secondaryMax) : null

  return <section className="card min-w-0 p-5 sm:p-6">
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div><h3 className="section-title">{title}</h3><p className="mt-1 text-xs text-slate-400">{subtitle}</p></div>
      <span className="self-start rounded-lg border border-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-500">Live Stream</span>
    </div>
    <div className="mb-4 flex gap-5 text-[10px] font-semibold text-slate-500">
      <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#4B6382]" /> {unitLabel}</span>
      {secondaryLabel && <span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full bg-[#A68868]" /> {secondaryLabel}</span>}
    </div>
    <div className="relative h-[230px] pl-9">
      <div className="absolute inset-y-0 left-0 flex flex-col justify-between pb-6 text-[9px] text-slate-400">
        <span>{maxVal}</span><span>{(maxVal * 0.75).toFixed(0)}</span><span>{(maxVal * 0.5).toFixed(0)}</span><span>{(maxVal * 0.25).toFixed(0)}</span><span>0</span>
      </div>
      <div className="relative h-[204px] overflow-hidden">
        {[0, 1, 2, 3, 4].map(i => <div key={i} className="absolute inset-x-0 border-t border-dashed border-slate-200/70" style={{ top: `${i * 25}%` }} />)}
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 552 130" preserveAspectRatio="none">
          <defs><linearGradient id={`graph-${title.replaceAll(' ', '')}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4B6382" stopOpacity=".22" /><stop offset="1" stopColor="#4B6382" stopOpacity="0" /></linearGradient></defs>
          <polygon points={`${primaryPoints} 552,130 0,130`} fill={`url(#graph-${title.replaceAll(' ', '')})`} />
          <polyline points={primaryPoints} fill="none" stroke="#4B6382" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
          {secondaryPoints && <polyline points={secondaryPoints} fill="none" stroke="#A68868" strokeWidth="2.2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />}
        </svg>
      </div>
      <div className="flex justify-between text-[9px] text-slate-400"><span>Awal Sesi</span><span>Tengah</span><span>Terbaru</span></div>
    </div>
  </section>
}

function MonitoringPage({ data, history }: { data: TelemetryRecord; history: TelemetryRecord[] }) {
  const [tab, setTab] = useState<'water' | 'env'>('water')
  const jarakPermukaan = Math.max(0, 35.0 - data.tinggi_cm)
  const rain = getRainInfo(data)

  return <>
    <PageHeading eyebrow="Live Sensor" title="Monitoring Kondisi Saluran" description="Pembacaan sensor langsung dari ESP32 melalui MQTT dan Firebase Realtime Database." />
    <div className="mb-5 grid w-full grid-cols-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm sm:inline-flex sm:w-auto">
      <button onClick={() => setTab('water')} className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-[10px] font-bold transition sm:gap-2 sm:px-4 sm:text-xs ${tab === 'water' ? 'bg-[#4B6382] text-white shadow-md shadow-[#CDD5DB]' : 'text-slate-500 hover:bg-slate-50'}`}><Icon name="water" className="h-4 w-4 shrink-0" /> Ketinggian Air (HC-SR04)</button>
      <button onClick={() => setTab('env')} className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-[10px] font-bold transition sm:gap-2 sm:px-4 sm:text-xs ${tab === 'env' ? 'bg-[#A68868] text-white shadow-md shadow-[#E3C39D]/50' : 'text-slate-500 hover:bg-slate-50'}`}><Icon name="rain" className="h-4 w-4 shrink-0" /> Cuaca & Lingkungan (DHT22)</button>
    </div>
    {tab === 'water' ? <div className="animate-page">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon="water" color="bg-[#e7ebee] text-[#4B6382]" label="Ketinggian Air" value={data.tinggi_cm.toFixed(1)} unit="cm" footer={<>Batas maksimal 9.0 cm</>} />
        <MetricCard icon="activity" color="bg-[#e1e6ea] text-[#4B6382]" label="Kapasitas" value={Math.round(data.kapasitas_persen).toString()} unit="%" footer={<>Status: {data.status_eta}</>} />
        <MetricCard icon="sensor" color="bg-[#dce3e8] text-[#071739]" label="Jarak Sensor ke Air" value={jarakPermukaan.toFixed(1)} unit="cm" footer={<>Tinggi pasang sensor 35 cm</>} />
        <MetricCard icon="trending" color="bg-amber-50 text-amber-600" label="Laju Kenaikan (EMA)" value={`${data.laju_cm_s >= 0 ? '+' : ''}${data.laju_cm_s.toFixed(2)}`} unit="cm/s" footer={<>ETA: {formatEta(data.eta_detik)}</>} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <GraphCard title="Perubahan Ketinggian Air" subtitle="Rekaman ketinggian air sesi aktif (cm)" values={history.map(r => r.tinggi_cm)} maxVal={9} unitLabel="Tinggi Air (cm)" />
        </div>
        <WaterGauge data={data} />
      </div>
    </div> : <div className="animate-page">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon="rain" color="bg-[#eee4da] text-[#A68868]" label="Rain Index (AO)" value={String(rain.index)} unit="/100" footer={<>{rain.category} • ADC {rain.adc}</>} />
        <MetricCard icon="sensor" color="bg-[#dce3e8] text-[#071739]" label="Suhu Udara (DHT22)" value={data.suhu_c.toFixed(1)} unit="°C" footer={<>Pin D32 • Sampling 2 detik</>} />
        <MetricCard icon="water" color="bg-emerald-50 text-emerald-600" label="Kelembaban Relatif" value={data.kelembapan_persen.toFixed(1)} unit="%" footer={<>Sensor DHT22 aktif</>} />
        <MetricCard icon="wifi" color="bg-sky-50 text-sky-600" label="Mode Jaringan" value={data.mode_jaringan} unit="" footer={<>Log lokal LittleFS tetap aktif</>} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <GraphCard
            title="Suhu & Kelembaban Lingkungan"
            subtitle="Data sensor DHT22 selama pengujian"
            values={history.map(r => r.kelembapan_persen)}
            maxVal={100}
            unitLabel="Kelembaban (%)"
            secondaryValues={history.map(r => r.suhu_c)}
            secondaryMax={50}
            secondaryLabel="Suhu (°C)"
          />
        </div>
        <section className="card p-6">
          <h3 className="section-title">Peran Sensor Hujan</h3>
          <p className="mt-1 text-xs text-slate-400">Konteks cuaca & klasifikasi Rain Index</p>
          <div className="mt-5 space-y-4">
            <div className={`rounded-xl border p-3.5 ${rain.index >= 20 ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50'}`}>
              <p className="text-[10px] font-bold uppercase text-slate-500">Kondisi Pelat Sensor Saat Ini</p>
              <p className="mt-1 text-base font-extrabold text-slate-800">{rain.category} ({rain.index}/100)</p>
              <p className="mt-0.5 text-[10px] font-semibold text-slate-500">Nilai ADC Mentah: {rain.adc}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <div className="rounded-lg bg-slate-50 p-2"><b className="text-slate-700">0–19</b><p className="text-slate-400">Tidak Hujan</p></div>
              <div className="rounded-lg bg-sky-50 p-2"><b className="text-sky-700">20–44</b><p className="text-sky-500">Hujan Ringan</p></div>
              <div className="rounded-lg bg-amber-50 p-2"><b className="text-amber-700">45–74</b><p className="text-amber-600">Hujan Sedang</p></div>
              <div className="rounded-lg bg-rose-50 p-2"><b className="text-rose-700">75–100</b><p className="text-rose-500">Hujan Deras</p></div>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Pada sistem <b>AquaSense</b>, sensor hujan membedakan kenaikan muka air akibat hujan dengan lonjakan air non-hujan (limbah/sampah) untuk evaluasi <i>false alarm</i> tanpa memblokir peringatan ETA.
            </p>
          </div>
        </section>
      </div>
    </div>}
  </>
}

function PredictionPage({ data, history, evaluasi }: { data: TelemetryRecord; history: TelemetryRecord[]; evaluasi: EvaluasiData | null }) {
  const levels = [
    { name: 'AMAN', desc: 'ETA > 90 detik · Normal', dot: 'bg-emerald-500', activeStyle: 'border-emerald-300 bg-emerald-50' },
    { name: 'WASPADA', desc: 'ETA 26–90 detik · LED Kuning', dot: 'bg-amber-400', activeStyle: 'border-amber-300 bg-amber-50' },
    { name: 'SIAGA', desc: 'ETA 9–25 detik · Merah Kedip', dot: 'bg-orange-500', activeStyle: 'border-orange-300 bg-orange-50' },
    { name: 'AWAS', desc: 'ETA ≤ 8 detik · Merah Penuh', dot: 'bg-rose-600', activeStyle: 'border-rose-300 bg-rose-50' },
  ]

  return <>
    <PageHeading
      eyebrow="Early Warning System • ETA"
      title="Estimasi Waktu Luapan & Evaluasi"
      description="Perbandingan waktu respon peringatan dini berbasis laju kenaikan (ETA) terhadap metode ambang statis 80%."
      action={<span className={`flex items-center gap-2 self-start rounded-xl border px-3.5 py-2.5 text-[11px] font-bold ${getStatusBadgeStyle(data.status_eta)}`}><Icon name="shield" className="h-4 w-4" /> Status saat ini: {data.status_eta}</span>}
    />
    <div className="grid gap-4 sm:grid-cols-3">
      <MetricCard icon="clock" color="bg-[#e7ebee] text-[#4B6382]" label="Estimasi Luapan (ETA)" value={formatEta(data.eta_detik)} unit="" footer={<>Laju EMA: {data.laju_cm_s.toFixed(3)} cm/s</>} />
      <MetricCard
        icon="trending"
        color="bg-emerald-50 text-emerald-600"
        label="Keunggulan Lead Time"
        value={evaluasi?.selisih_lead_time_s != null ? `+${evaluasi.selisih_lead_time_s}` : '---'}
        unit={evaluasi?.selisih_lead_time_s != null ? 'detik' : ''}
        footer={<>Lebih cepat dari ambang statis 80%</>}
      />
      <MetricCard icon="warning" color="bg-[#eee4da] text-[#A68868]" label="Status Statis 80% (7.2 cm)" value={data.status_statis_80} unit="" footer={<>Kapasitas saat ini: {data.kapasitas_persen.toFixed(1)}%</>} />
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <GraphCard
          title="Grafik Kenaikan Muka Air vs Kapasitas"
          subtitle="Visualisasi laju kenaikan air menuju batas luapan 9 cm"
          values={history.map(r => r.tinggi_cm)}
          maxVal={9}
          unitLabel="Tinggi Air (cm)"
          secondaryValues={history.map(r => r.kapasitas_persen)}
          secondaryMax={100}
          secondaryLabel="Kapasitas (%)"
        />
      </div>
      <section className="card p-6">
        <h3 className="section-title">Evaluasi Perbandingan Metode</h3>
        <p className="mt-1 text-xs text-slate-400">Hasil kalkulasi otomatis sesi aktif</p>
        <div className="mt-6 space-y-4">
          {[
            ['Metode Aktif', 'EMA (α=0.35) + Proyeksi ETA'],
            ['Total Sampel Uji', `${evaluasi?.total_sampel ?? history.length} detik`],
            ['Tinggi Maksimum', `${(evaluasi?.tinggi_maks_cm ?? data.tinggi_cm).toFixed(2)} cm`],
            ['Waktu Trigger ETA', evaluasi?.waktu_trigger_eta_s != null ? `t = ${evaluasi.waktu_trigger_eta_s}s (${evaluasi.status_trigger_eta})` : 'Belum terpicu'],
            ['Waktu Trigger Statis 80%', evaluasi?.waktu_trigger_statis_80_s != null ? `t = ${evaluasi.waktu_trigger_statis_80_s}s (7.2 cm)` : 'Belum terpicu'],
            ['Selisih Lead Time', evaluasi?.selisih_lead_time_s != null ? `${evaluasi.selisih_lead_time_s} detik lebih awal` : 'Menunggu ambang 80%'],
          ].map(([label, value]) => <div key={label} className="flex items-start justify-between gap-4 border-b border-slate-200/60 pb-3 text-[11px] last:border-0"><span className="text-slate-400">{label}</span><b className="text-right text-slate-700">{value}</b></div>)}
        </div>
      </section>
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <section className="card p-6">
        <div className="mb-5"><h3 className="section-title">4 Level Peringatan Bertingkat</h3><p className="mt-1 text-xs text-slate-400">Berdasarkan sisa waktu menuju luapan (ETA)</p></div>
        <div className="grid gap-3 sm:grid-cols-2">
          {levels.map((lvl) => {
            const isCurrent = data.status_eta === lvl.name
            return <div key={lvl.name} className={`rounded-xl border p-4 transition ${isCurrent ? lvl.activeStyle : 'border-slate-200/70 bg-white/40'}`}>
              <div className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${lvl.dot}`} /><b className="text-xs text-slate-800">{lvl.name}</b></div>
              <p className="mt-1 pl-[18px] text-[10px] text-slate-500">{lvl.desc}</p>
            </div>
          })}
        </div>
      </section>
      <section className="card p-6">
        <div className="mb-5 flex items-center justify-between"><div><h3 className="section-title">Indikator Lokal Perangkat</h3><p className="mt-1 text-xs text-slate-400">Status 3 LED & LCD I2C 16×2 pada ESP32</p></div><span className="status-safe">Offline-Safe</span></div>
        <div className="space-y-3">
          {[
            ['LCD I2C 16×2 (2 Layar)', 'Aktif (Bergantian 3 detik)', true],
            ['LED Hijau — Pin D26 (AMAN)', data.status_eta === 'AMAN' ? 'Menyala' : 'Mati', data.status_eta === 'AMAN'],
            ['LED Kuning — Pin D25 (WASPADA)', data.status_eta === 'WASPADA' ? 'Menyala' : 'Mati', data.status_eta === 'WASPADA'],
            ['LED Merah — Pin D27 (SIAGA / AWAS)', data.status_eta === 'SIAGA' ? 'Berkedip Cepat' : data.status_eta === 'AWAS' ? 'Menyala Penuh' : 'Mati', data.status_eta === 'SIAGA' || data.status_eta === 'AWAS'],
          ].map(([name, state, active]) => <div key={String(name)} className="flex items-center justify-between rounded-xl bg-white/60 px-4 py-3"><span className="text-[11px] font-semibold text-slate-700">{name}</span><span className={`text-[10px] font-bold ${active ? 'text-emerald-600' : 'text-slate-400'}`}>{state}</span></div>)}
        </div>
      </section>
    </div>
  </>
}

function HistoryPage({
  history,
  sesiUji,
  onReset,
  resetting,
}: {
  history: TelemetryRecord[]
  sesiUji: number
  onReset: () => void
  resetting: boolean
}) {
  const [view, setView] = useState<'all' | 'sensor' | 'prediction'>('all')
  const [query, setQuery] = useState('')

  const columns = [
    { key: 'waktu_uji_s', label: 'Waktu Uji (s)', group: 'all' },
    { key: 'mode_jaringan', label: 'Jaringan', group: 'all' },
    { key: 'tinggi_cm', label: 'Tinggi (cm)', group: 'sensor' },
    { key: 'kapasitas_persen', label: 'Kapasitas (%)', group: 'sensor' },
    { key: 'rain_index', label: 'Rain Index', group: 'sensor' },
    { key: 'rain_category', label: 'Kategori Hujan', group: 'sensor' },
    { key: 'suhu_c', label: 'Suhu (°C)', group: 'sensor' },
    { key: 'kelembapan_persen', label: 'RH (%)', group: 'sensor' },
    { key: 'laju_cm_s', label: 'Laju (cm/s)', group: 'prediction' },
    { key: 'eta_detik', label: 'ETA (detik)', group: 'prediction' },
    { key: 'status_eta', label: 'Status ETA', group: 'prediction' },
    { key: 'status_statis_80', label: 'Statis 80%', group: 'prediction' },
  ] as const

  const visibleColumns = columns.filter(column => view === 'all' || column.group === 'all' || column.group === view)
  const reversedHistory = [...history].reverse()
  const visibleRows = reversedHistory.filter(row => {
    const q = query.toLowerCase()
    const rain = getRainInfo(row)
    return (
      Object.values(row).some(value => String(value).toLowerCase().includes(q)) ||
      rain.category.toLowerCase().includes(q) ||
      String(rain.index).includes(q)
    )
  })

  const exportCsv = () => {
    const header = 'id,sesi_uji,created_at,waktu_uji_s,mode_jaringan,hujan,rain_adc,rain_index,rain_category,suhu_c,kelembapan_persen,tinggi_cm,kapasitas_persen,laju_cm_s,eta_detik,status_eta,status_statis_80\n'
    const csvRows = history.map((r) =>
      [
        r.id ?? '',
        r.sesi_uji,
        r.created_at,
        r.waktu_uji_s,
        r.mode_jaringan,
        r.hujan,
        r.rain_adc ?? '',
        r.rain_index ?? '',
        r.rain_category ?? '',
        r.suhu_c,
        r.kelembapan_persen,
        r.tinggi_cm,
        r.kapasitas_persen,
        r.laju_cm_s,
        r.eta_detik,
        r.status_eta,
        r.status_statis_80,
      ].join(',')
    )

    const blob = new Blob([header + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `hasil_uji_aquasense_sesi_${sesiUji}.csv`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return <>
    <PageHeading eyebrow={`Data Historis • Sesi Uji #${sesiUji}`} title="Log Telemetri Firebase" description="Seluruh rekaman pengujian tersimpan otomatis di Firebase Realtime Database dan siap diunduh ke CSV." />
    <section className="overflow-hidden rounded-2xl border border-slate-300/70 bg-[#f1eeea] shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-300/70 bg-[#e2e3e1] p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row">
          <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Cari status, kategori hujan, tinggi air..." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-medium text-slate-700 outline-none placeholder:text-slate-400 focus:border-[#4B6382] sm:max-w-[260px]" />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex min-w-0 items-center">
            <Icon name="overview" className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <select value={view} onChange={event => setView(event.target.value as typeof view)} className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-[11px] font-bold text-slate-600 outline-none hover:border-[#A4B5C4]">
              <option value="all">View: Semua Kolom</option>
              <option value="sensor">View: Data Sensor</option>
              <option value="prediction">View: Estimasi ETA & Evaluasi</option>
            </select>
          </label>
          <button onClick={onReset} disabled={resetting} className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"><Icon name="activity" className="h-4 w-4" /> {resetting ? 'Mereset...' : 'Reset Sesi Uji'}</button>
          <button onClick={exportCsv} className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-[11px] font-bold text-white hover:bg-slate-800"><Icon name="history" className="h-4 w-4" /> Export CSV</button>
        </div>
      </div>
      <div className="max-h-[460px] overflow-auto">
        <table className="w-full min-w-max border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-100 text-[9px] font-extrabold uppercase tracking-wider text-slate-500">
              <th className="sticky left-0 z-20 w-12 border-b border-r border-slate-200 bg-slate-100 px-3 py-3 text-center">#</th>
              {visibleColumns.map(column => <th key={column.key} className="whitespace-nowrap border-b border-r border-slate-200 px-4 py-3 last:border-r-0">{column.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {visibleRows.length === 0 ? (
              <tr><td colSpan={visibleColumns.length + 1} className="px-4 py-8 text-center text-xs text-slate-400">Belum ada data pada sesi ini. Nyalakan ESP32 atau lakukan simulasi kenaikan air.</td></tr>
            ) : visibleRows.map((row, index) => {
              const rain = getRainInfo(row)
              return <tr key={row.id || `${row.waktu_uji_s}-${index}`} className="group text-[11px] hover:bg-[#e7ebee]/50">
                <td className="sticky left-0 border-b border-r border-slate-100 bg-slate-50 px-3 py-3 text-center font-semibold text-slate-400 group-hover:bg-[#e7ebee]">{visibleRows.length - index}</td>
                {visibleColumns.map(column => {
                  const rawVal = row[column.key]
                  let displayVal = String(rawVal ?? '-')
                  if (column.key === 'eta_detik') {
                    displayVal = Number(rawVal) >= 999 ? '---' : `${Number(rawVal).toFixed(1)}s`
                  } else if (column.key === 'rain_index') {
                    displayVal = `${rain.index}/100 (ADC ${rain.adc})`
                  } else if (column.key === 'rain_category') {
                    displayVal = rain.category
                  }
                  return <td key={column.key} className={`whitespace-nowrap border-b border-r border-slate-100 px-4 py-3 last:border-r-0 ${column.key === 'status_eta' ? 'font-bold text-slate-800' : 'text-slate-600'}`}>{displayVal}</td>
                })}
              </tr>
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-[10px] text-slate-500">
        <span>Menampilkan {visibleRows.length} rekaman pada Sesi #{sesiUji}</span>
        <span>Sumber: Firebase Realtime Database</span>
      </div>
    </section>
  </>
}

function DevicesPage({
  data,
  deviceStatus,
  sesiUji,
  firebaseConnected,
  onReset,
  resetting,
}: {
  data: TelemetryRecord
  deviceStatus: string
  sesiUji: number
  firebaseConnected: boolean
  onReset: () => void
  resetting: boolean
}) {
  const isOnline = deviceStatus === 'LIVE'
  const jarakPermukaan = Math.max(0, 35.0 - data.tinggi_cm)
  const rain = getRainInfo(data)

  const deviceDetails = [
    ['ESP32 DevKit', isOnline ? 'LIVE' : 'Offline', isOnline ? 'Wi-Fi ARTUP • Firebase Live' : 'Terputus • Berjalan Lokal', 'device', isOnline ? 'emerald' : 'amber'],
    ['Broker MQTT', isOnline ? 'Aktif' : 'Standby', 'broker.hivemq.com:1883', 'wifi', isOnline ? 'emerald' : 'amber'],
    ['Sensor HC-SR04', 'Normal', `Pin D13/D12 • Jarak ${jarakPermukaan.toFixed(1)} cm`, 'sensor', 'emerald'],
    ['Sensor DHT22', 'Normal', `Pin D32 • ${data.suhu_c.toFixed(1)}°C / ${data.kelembapan_persen.toFixed(1)}%`, 'activity', 'emerald'],
    ['Sensor Hujan', 'Normal', `Pin D34 (AO) • ${rain.category} (${rain.index}/100)`, 'rain', 'emerald'],
    ['LCD 16×2 & 3 LED', 'Aktif', 'I²C 0x27 & Pin D25–D27', 'warning', 'emerald'],
  ] as const

  return <>
    <PageHeading
      eyebrow="Device Health & Resilience"
      title="Status Perangkat & Ketahanan Jaringan"
      description="Pantau konektivitas MQTT serta kesiapan mode peringatan lokal ESP32 saat koneksi internet diputus."
      action={<button onClick={onReset} disabled={resetting} className="flex items-center gap-2 self-start rounded-xl bg-[#4B6382] px-4 py-3 text-[11px] font-bold text-white shadow-lg shadow-[#CDD5DB] hover:bg-[#071739] disabled:cursor-not-allowed disabled:opacity-60"><Icon name="activity" className="h-4 w-4" /> {resetting ? 'Mereset...' : 'Reset Sesi & ESP32'}</button>}
    />
    {!isOnline && <div className="mb-4 flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-[11px] font-semibold text-amber-800"><Icon name="warning" className="h-5 w-5 shrink-0" /> Koneksi jaringan terputus (OFFLINE). ESP32 otomatis menjalankan kalkulasi ETA, LCD 16×2, 3 LED, dan log CSV lokal di LittleFS tanpa hambatan.</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {deviceDetails.map(([name, state, detail, icon, tone]) => <section key={name} className="card relative overflow-hidden p-5" style={{ backgroundColor: metricSurfaces[icon].background, borderColor: metricSurfaces[icon].border }}><span className="absolute inset-x-0 top-0 h-[3px]" style={{ backgroundColor: metricSurfaces[icon].accent, boxShadow: `0 0 12px ${metricSurfaces[icon].accent}80` }} /><div className="flex items-start justify-between"><span className={`grid h-11 w-11 place-items-center rounded-xl ${tone === 'emerald' ? 'bg-white/45 text-[#4B6382]' : 'bg-amber-50 text-amber-600'}`}><Icon name={icon} /></span><span className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-bold ${tone === 'emerald' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}><i className={`h-1.5 w-1.5 rounded-full ${tone === 'emerald' ? 'bg-emerald-500' : 'bg-amber-400'}`} />{state}</span></div><h3 className="mt-5 text-sm font-extrabold text-slate-800">{name}</h3><p className="mt-1 text-[11px] text-slate-500">{detail}</p><div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/45"><div className={`h-full rounded-full ${tone === 'emerald' ? 'w-[100%] bg-emerald-500' : 'w-[50%] bg-amber-400'}`} /></div></section>)}
    </div>
    <div className="mt-4 grid gap-4 lg:grid-cols-3">
      <section className="card p-6 lg:col-span-2">
        <div className="mb-4"><h3 className="section-title">Arsitektur Tahan Gangguan</h3><p className="mt-1 text-xs text-slate-400">Alur pemrosesan edge pada ESP32 dan sinkronisasi cloud</p></div>
        <div className="grid gap-3 sm:grid-cols-3 text-[11px]">
          <div className="rounded-xl bg-white/60 p-4"><b className="text-slate-800">1. Edge Processing</b><p className="mt-1 text-slate-500">Kalkulasi EMA & ETA diproses penuh di ESP32 setiap 1 detik tanpa bergantung server.</p></div>
          <div className="rounded-xl bg-white/60 p-4"><b className="text-slate-800">2. Failover Otomatis</b><p className="mt-1 text-slate-500">Saat Wi-Fi/MQTT putus, LWT mengirim status OFFLINE dan log tetap disimpan di LittleFS.</p></div>
          <div className="rounded-xl bg-white/60 p-4"><b className="text-slate-800">3. Cloud Sync</b><p className="mt-1 text-slate-500">Backend Node.js meneruskan telemetri MQTT ke Firebase Realtime Database.</p></div>
        </div>
      </section>
      <section className="card p-6"><h3 className="section-title">Informasi Sistem</h3><p className="mt-1 text-xs text-slate-400">Parameter konfigurasi aktif</p><div className="mt-6 space-y-4">
        {[
          ['Topik MQTT', 'aquasense/kel8_2026'],
          ['Sesi Pengujian', `Sesi #${sesiUji}`],
          ['Status Koneksi', isOnline ? 'LIVE' : 'OFFLINE'],
          ['Interval Sampling', '1 detik (Non-blocking)'],
          ['Database Cloud', firebaseConnected ? 'Firebase Cloud (Terhubung)' : 'Firebase Cloud (Menghubungkan...)'],
        ].map(([a, b]) => <div key={a} className="flex justify-between border-b border-slate-200/60 pb-3 text-[11px]"><span className="text-slate-400">{a}</span><b className={a === 'Status Koneksi' ? (isOnline ? 'text-emerald-600' : 'text-rose-600') : 'text-slate-700'}>{b}</b></div>)}
      </div></section>
    </div>
  </>
}

function AboutUsPage() {
  const teamMembers = [
    {
      initials: 'MD',
      name: 'Muhammad Dwi Saputra',
      nim: '25051204260',
      role: 'Fullstack Dashboard, Backend & Integrasi Cloud',
      github: 'https://github.com/POKSI77',
      handle: '@POKSI77',
      accent: '#2F80ED',
      background: '#e3e9ed',
      border: '#c4d0d8',
    },
    {
      initials: 'SA',
      name: 'Shofie Ardhya Shafina',
      nim: '25051204279',
      role: 'Firmware ESP32 & Algoritma ETA',
      github: 'https://github.com/Shofie070',
      handle: '@Shofie070',
      accent: '#4B6382',
      background: '#e5e9ec',
      border: '#c8d1d8',
    },
    {
      initials: 'AI',
      name: 'Aurora Ilmannafia',
      nim: '25051204276',
      role: 'Perakitan Hardware & Kalibrasi Sensor',
      github: 'https://github.com/auroranafia',
      handle: '@auroranafia',
      accent: '#A68868',
      background: '#ebe6df',
      border: '#d9cbbc',
    },
    {
      initials: 'RA',
      name: 'Renza Alvianino',
      nim: '25051204286',
      role: 'Pengujian Sistem, Analisis Data & Maket',
      github: 'https://github.com/renza22',
      handle: '@renza22',
      accent: '#071739',
      background: '#e1e6ea',
      border: '#c2cdd5',
    },
  ]

  const academicAndTech = [
    ['Institusi', 'Universitas Negeri Surabaya'],
    ['Program Studi', 'S1 Teknik Informatika • TI2024K'],
    ['Mata Kuliah', 'Internet of Things (IoT)'],
    ['Perangkat Keras', 'ESP32, HC-SR04, DHT22, Rain Sensor, LCD I2C 16×2, 3 LED'],
    ['Perangkat Lunak', 'MQTT HiveMQ, Node.js Express, Firebase Realtime Database, React + TypeScript'],
  ]

  return <>
    <PageHeading
      eyebrow="Kelompok 3 • Internet of Things (IoT)"
      title="Tentang AquaSense"
      description="Sistem monitoring ketinggian air dan peringatan dini luapan berbasis estimasi waktu (ETA) serta ketahanan jaringan lokal."
    />

    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="section-title">Konsep & Inovasi AquaSense</h3>
            <p className="mt-1 text-xs text-slate-400">Prediksi dini adaptif & ketahanan operasi offline</p>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#071739] text-white">
            <Icon name="prediction" className="h-5 w-5" />
          </span>
        </div>
        <div className="space-y-3 text-xs leading-relaxed text-slate-600">
          <p>
            AquaSense menghitung estimasi sisa waktu menuju luapan (<em>Estimated Time to Arrival / ETA</em>) berdasarkan laju kenaikan muka air yang dihaluskan menggunakan <strong className="text-[#071739]">Exponential Moving Average (EMA)</strong>. Dengan memantau kecepatan naiknya air secara real-time, peringatan dini (WASPADA, SIAGA, hingga AWAS) dapat muncul lebih cepat dibandingkan metode konvensional berbasis ambang statis 80% (<span className="font-semibold text-[#A68868]">7.2 cm</span>).
          </p>
          <p>
            Untuk menjaga keandalan di lapangan saat koneksi Wi-Fi atau broker MQTT terputus, seluruh kalkulasi tetap berjalan mandiri pada ESP32. Status bahaya langsung ditampilkan melalui <strong className="text-[#071739]">LCD I2C 16×2</strong> dan <strong className="text-[#071739]">3 LED indikator</strong>, sementara rekaman telemetri diamankan ke penyimpanan log lokal <strong className="text-[#071739]">LittleFS</strong>.
          </p>
        </div>
      </section>

      <section className="card p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h3 className="section-title">Identitas Akademik & Teknologi</h3>
            <p className="mt-1 text-xs text-slate-400">Spesifikasi perangkat keras, perangkat lunak, & afiliasi</p>
          </div>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#4B6382] text-white">
            <Icon name="shield" className="h-5 w-5" />
          </span>
        </div>
        <div className="mt-4 space-y-3">
          {academicAndTech.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 border-b border-slate-200/60 pb-2.5 text-[11px] sm:flex-row sm:items-start sm:justify-between sm:gap-4">
              <span className="shrink-0 font-semibold text-slate-400">{label}</span>
              <span className="font-bold text-[#071739] sm:text-right">{value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>

    <div className="mt-6">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="section-title">Tim Pengembang Kelompok 3</h3>
          <p className="mt-1 text-xs text-slate-400">Kolaborasi mahasiswa S1 Teknik Informatika • TI2024K</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {teamMembers.map((member) => (
          <section
            key={member.nim}
            className="card relative flex min-h-[340px] flex-col items-center overflow-hidden px-6 pt-9 pb-6 text-center"
            style={{ backgroundColor: member.background, borderColor: member.border }}
          >
            <span
              className="absolute inset-x-0 top-0 h-[3px]"
              style={{ backgroundColor: member.accent, boxShadow: `0 0 12px ${member.accent}80` }}
            />
            <img
              src={`${member.github}.png`}
              alt={member.name}
              onError={(e) => {
                e.currentTarget.style.display = 'none'
                e.currentTarget.nextElementSibling?.classList.remove('hidden')
              }}
              className="h-24 w-24 shrink-0 rounded-full bg-[#071739] object-cover shadow-md ring-4 ring-white/80"
            />
            <span className="hidden grid h-24 w-24 shrink-0 place-items-center rounded-full bg-[#071739] text-lg font-extrabold tracking-wide text-white shadow-md ring-4 ring-white/80">
              {member.initials}
            </span>
            <span className="mt-4 rounded-full bg-white/70 px-3 py-1 text-[10px] font-bold tracking-wider text-slate-600">
              NIM {member.nim}
            </span>
            <h4 className="mt-4 text-[15px] font-extrabold text-slate-900">{member.name}</h4>
            <p className="mt-2 mb-8 text-xs leading-relaxed text-slate-500">{member.role}</p>
            <a
              href={member.github}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-auto inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#071739] px-4 py-3 text-[11px] font-bold text-white transition hover:bg-[#4B6382]"
            >
              <span>GitHub • {member.handle}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </section>
        ))}
      </div>
    </div>
    <p className="mt-7 text-center text-[10px] text-slate-400">AquaSense Monitoring System • Kelompok 3 Teknik Informatika Unesa Universitas Negeri Surabaya</p>
  </>
}

const emptyTelemetry: TelemetryRecord = {
  sesi_uji: 1,
  created_at: '',
  waktu_uji_s: 0,
  mode_jaringan: 'OFFLINE',
  hujan: 'KERING',
  rain_adc: 4095,
  rain_index: 0,
  rain_category: 'Tidak Hujan',
  suhu_c: 0,
  kelembapan_persen: 0,
  tinggi_cm: 0,
  kapasitas_persen: 0,
  laju_cm_s: 0,
  eta_detik: 9999,
  status_eta: 'AMAN',
  status_statis_80: 'NORMAL',
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activePage, setActivePage] = useState<PageKey>('overview')
  const [sesiUji, setSesiUji] = useState<number>(1)
  const [latest, setLatest] = useState<TelemetryRecord>(emptyTelemetry)
  const [history, setHistory] = useState<TelemetryRecord[]>([])
  const [firebaseConnected, setFirebaseConnected] = useState<boolean>(false)
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number | null>(null)
  const [deviceStatus, setDeviceStatus] = useState<'LIVE' | 'OFFLINE'>('OFFLINE')
  const [resetStatus, setResetStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')

  useEffect(() => {
    const checkStatus = () => {
      if (lastUpdatedMs === null || Date.now() - lastUpdatedMs > 10_000) {
        setDeviceStatus('OFFLINE')
      } else {
        setDeviceStatus('LIVE')
      }
    }

    checkStatus()
    const timer = window.setInterval(checkStatus, 1000)
    return () => window.clearInterval(timer)
  }, [lastUpdatedMs])

  useEffect(() => {
    const connectedRef = ref(db, '.info/connected')
    const unsubConnected = onValue(connectedRef, (snap) => {
      setFirebaseConnected(Boolean(snap.val()))
    })

    const sesiRef = ref(db, `${AQUASENSE_ROOT}/sesi_aktif`)
    const unsubSesi = onValue(sesiRef, (snap) => {
      const val = snap.val()
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        setSesiUji(val)
      }
    })

    const latestRef = ref(db, `${AQUASENSE_ROOT}/latest`)
    const unsubLatest = onValue(latestRef, (snap) => {
      const val = snap.val() as TelemetryRecord | null
      if (val) {
        setLatest(val)
        const ts =
          typeof val.timestamp === 'number' && Number.isFinite(val.timestamp)
            ? val.timestamp
            : val.created_at
              ? Date.parse(val.created_at)
              : Date.now()
        if (!Number.isNaN(ts)) {
          setLastUpdatedMs(ts)
          setDeviceStatus(Date.now() - ts <= 10_000 ? 'LIVE' : 'OFFLINE')
        } else {
          setLastUpdatedMs(null)
          setDeviceStatus('OFFLINE')
        }
      } else {
        setLatest(emptyTelemetry)
        setLastUpdatedMs(null)
        setDeviceStatus('OFFLINE')
      }
    })

    return () => {
      unsubConnected()
      unsubSesi()
      unsubLatest()
    }
  }, [])

  useEffect(() => {
    const historyQuery = query(
      ref(db, `${AQUASENSE_ROOT}/telemetry/sesi_${sesiUji}`),
      limitToLast(100)
    )
    const unsubHistory = onValue(historyQuery, (snap) => {
      const rows: TelemetryRecord[] = []
      snap.forEach((child) => {
        const val = child.val() as TelemetryRecord | null
        if (val) {
          rows.push({ id: child.key ?? undefined, ...val })
        }
      })
      setHistory(rows)
    })

    return () => unsubHistory()
  }, [sesiUji])

  const evaluasi = useMemo<EvaluasiData | null>(() => {
    if (history.length === 0) {
      return { sesi_uji: sesiUji, message: 'Belum ada data pada sesi ini' }
    }

    const firstETA = history.find((r) => r.status_eta !== 'AMAN')
    const firstStatis80 = history.find((r) => r.kapasitas_persen >= 80.0)
    const maxTinggi = Math.max(...history.map((r) => r.tinggi_cm))

    let selisihLeadTime: number | null = null
    if (firstETA && firstStatis80) {
      selisihLeadTime = Number((firstStatis80.waktu_uji_s - firstETA.waktu_uji_s).toFixed(2))
    }

    return {
      sesi_uji: sesiUji,
      total_sampel: history.length,
      tinggi_maks_cm: maxTinggi,
      waktu_trigger_eta_s: firstETA ? firstETA.waktu_uji_s : null,
      status_trigger_eta: firstETA ? firstETA.status_eta : null,
      waktu_trigger_statis_80_s: firstStatis80 ? firstStatis80.waktu_uji_s : null,
      selisih_lead_time_s: selisihLeadTime,
    }
  }, [history, sesiUji])

  const handleResetSession = async () => {
    const nextSession = sesiUji + 1
    if (!window.confirm(`Mulai ulang sesi pengujian ke Sesi #${nextSession}? Data terbaru pada sesi saat ini akan diarsipkan.`)) {
      return
    }
    setResetStatus('loading')
    try {
      await Promise.all([
        set(ref(db, `${AQUASENSE_ROOT}/sesi_aktif`), nextSession),
        remove(ref(db, `${AQUASENSE_ROOT}/latest`)),
      ])
      setSesiUji(nextSession)
      setLatest(emptyTelemetry)
      setHistory([])
      setLastUpdatedMs(null)
      setDeviceStatus('OFFLINE')
      setResetStatus('success')
      window.setTimeout(() => setResetStatus('idle'), 2500)
    } catch (err) {
      console.error('Gagal reset sesi:', err)
      setResetStatus('error')
      window.setTimeout(() => setResetStatus('idle'), 3000)
    }
  }

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const isOnline = deviceStatus === 'LIVE'
  const rain = getRainInfo(latest)
  const recentRows = [...history].reverse().slice(0, 4)
  const warningLevels = [
    ['AMAN', 'ETA > 90 detik', 'bg-emerald-500'],
    ['WASPADA', 'ETA 26–90 detik', 'bg-amber-400'],
    ['SIAGA', 'ETA 9–25 detik', 'bg-orange-500'],
    ['AWAS', 'ETA ≤ 8 detik / ≥ 90%', 'bg-rose-600'],
  ] as const

  return <div className="min-h-screen bg-[#e8e5e1] text-slate-800">
    <Sidebar
      open={menuOpen}
      active={activePage}
      onNavigate={setActivePage}
      onClose={() => setMenuOpen(false)}
      deviceStatus={deviceStatus}
      sesiUji={sesiUji}
      hasAlert={latest.status_eta !== 'AMAN'}
    />
    <main className="dashboard-main min-w-0 lg:ml-[264px]">
      <header className="sticky top-0 z-20 flex h-[70px] items-center justify-between border-b border-slate-300/70 bg-[#e8e5e1]/90 px-3 backdrop-blur-xl sm:h-[82px] sm:px-7 lg:px-9">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 sm:h-10 sm:w-10 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Buka menu"><Icon name="menu" /></button>
          <div className="min-w-0">
            <h1 className="truncate text-[15px] font-extrabold tracking-tight text-slate-900 sm:text-[18px]">{pageMeta[activePage].title}</h1>
            <p className="hidden text-[11px] text-slate-400 sm:block">{pageMeta[activePage].subtitle}</p>
          </div>
        </div>
        <div className="ml-2 flex shrink-0 items-center gap-2 sm:gap-4">
          <div className="hidden items-center gap-2 rounded-lg border border-slate-300/70 bg-[#f1eeea] px-3 py-1.5 text-[11px] font-semibold text-slate-600 sm:flex">
            <span className={`h-2 w-2 rounded-full ${firebaseConnected ? (isOnline ? 'bg-emerald-500 shadow-[0_0_0_4px_#d1fae5]' : 'bg-amber-400 shadow-[0_0_0_4px_#fef3c7]') : 'bg-rose-500 shadow-[0_0_0_4px_#ffe4e6]'}`} />
            {firebaseConnected ? (isOnline ? `Firebase Cloud • LIVE (Sesi #${sesiUji})` : `Firebase Cloud • OFFLINE (Sesi #${sesiUji})`) : 'Menghubungkan Firebase...'}
          </div>
          <button
            onClick={handleResetSession}
            disabled={resetStatus === 'loading'}
            className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
              resetStatus === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                : resetStatus === 'error'
                  ? 'border-rose-300 bg-rose-50 text-rose-700'
                  : 'border-slate-300/80 bg-[#f1eeea] text-slate-700 hover:bg-white'
            }`}
          >
            {resetStatus === 'loading'
              ? 'Mereset...'
              : resetStatus === 'success'
                ? `Sesi #${sesiUji} Aktif!`
                : resetStatus === 'error'
                  ? 'Gagal Reset'
                  : 'Reset Uji'}
          </button>
          <div className="hidden h-8 w-px bg-slate-200 sm:block" />
          <div className="hidden items-center gap-2.5 sm:flex">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-slate-700 to-slate-900 text-xs font-bold text-white">K3</span>
            <span className="hidden text-left md:block"><b className="block text-[11px] text-slate-700">Kelompok 3</b><span className="block text-[9px] text-slate-400">Internet of Things</span></span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] p-3 sm:p-7 lg:p-9">
        {activePage === 'overview' ? <>
          <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-[10px] font-bold uppercase tracking-[.15em] text-[#4B6382] sm:text-[11px]">{todayFormatted}</p>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">Monitoring Drainase AquaSense</h2>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400 sm:text-xs">Sistem peringatan dini luapan berbasis estimasi waktu (ETA) dan mode tahan gangguan jaringan.</p>
            </div>
            <div className={`flex items-center gap-2 self-start rounded-xl border px-3.5 py-2.5 text-[11px] font-bold ${getStatusBadgeStyle(latest.status_eta)}`}>
              <Icon name="shield" className="h-4 w-4" />
              {isOnline ? `Status Saluran: ${latest.status_eta}` : `OFFLINE • Status Terakhir: ${latest.status_eta}`}
            </div>
          </div>

          <div className="overview-metrics grid gap-3 sm:grid-cols-2 sm:gap-4">
            <MetricCard
              icon="water"
              color="bg-[#e7ebee] text-[#4B6382]"
              label="Ketinggian Air"
              value={latest.tinggi_cm.toFixed(1)}
              unit="cm"
              footer={<><span className="flex items-center gap-1 text-slate-700"><Icon name="trending" className="h-3 w-3" /> {latest.laju_cm_s >= 0 ? '+' : ''}{latest.laju_cm_s.toFixed(2)} cm/s</span><span>laju EMA</span></>}
            />
            <MetricCard
              icon="activity"
              color="bg-[#e1e6ea] text-[#4B6382]"
              label="Kapasitas Drainase"
              value={Math.round(latest.kapasitas_persen).toString()}
              unit="%"
              footer={<><span className="h-1.5 w-1.5 rounded-full bg-sky-500" /><span>Batas luapan 9.0 cm</span></>}
            />
            <MetricCard
              icon="rain"
              color="bg-[#eee4da] text-[#A68868]"
              label="Rain Index & Cuaca"
              value={String(rain.index)}
              unit="/100"
              footer={<><span className="rounded-md bg-[#e1e6ea] px-2 py-0.5 text-[#4B6382]">{rain.category}</span><span>{latest.suhu_c.toFixed(1)}°C • RH {latest.kelembapan_persen.toFixed(0)}%</span></>}
            />
            <MetricCard
              icon="warning"
              color="bg-emerald-50 text-emerald-600"
              label="Status Peringatan"
              value={latest.status_eta}
              unit=""
              footer={<><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /><span>ETA: {formatEta(latest.eta_detik)}</span></>}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <MainChart history={history} />
            <WaterGauge data={latest} />
            <Prediction data={latest} evaluasi={evaluasi} />
            <section className="card p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between"><div><h2 className="section-title">Status Perangkat</h2><p className="mt-1 text-xs text-slate-400">Kondisi hardware & sensor</p></div><button onClick={() => setActivePage('devices')} className="text-[10px] font-bold text-[#4B6382] hover:text-[#071739]">Lihat detail</button></div>
              <div className="space-y-1">
                {[
                  { icon: 'wifi' as IconName, name: 'Koneksi ESP32 (MQTT)', detail: isOnline ? 'Wi-Fi ARTUP • Terhubung' : 'Offline • Mode Lokal', state: isOnline ? 'Online' : 'Offline', ok: isOnline },
                  { icon: 'sensor' as IconName, name: 'Sensor HC-SR04', detail: `Jarak air: ${Math.max(0, 35 - latest.tinggi_cm).toFixed(1)} cm`, state: 'Normal', ok: true },
                  { icon: 'rain' as IconName, name: 'DHT22 & Sensor Hujan', detail: `${latest.suhu_c.toFixed(1)}°C • ${rain.category} (${rain.index}/100)`, state: 'Normal', ok: true },
                ].map(item => <div key={item.name} className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50">
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-slate-50 text-slate-500"><Icon name={item.icon} className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1"><p className="truncate text-[11px] font-bold text-slate-700">{item.name}</p><p className="mt-0.5 text-[9px] text-slate-400">{item.detail}</p></div>
                  <span className={`flex items-center gap-1.5 text-[9px] font-bold ${item.ok ? 'text-emerald-600' : 'text-rose-600'}`}><i className={`h-1.5 w-1.5 rounded-full ${item.ok ? 'bg-emerald-500' : 'bg-rose-500'}`} />{item.state}</span>
                </div>)}
              </div>
            </section>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <section className="card min-w-0 p-4 sm:p-6 lg:col-span-2">
              <div className="mb-5 flex items-center justify-between"><div><h2 className="section-title">Telemetri Terbaru</h2><p className="mt-1 text-xs text-slate-400">Pembacaan terakhir masuk ke Firebase</p></div><button onClick={() => setActivePage('history')} className="text-[10px] font-bold text-[#4B6382]">Lihat semua</button></div>
              <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left"><thead><tr className="border-b border-slate-200/70 text-[9px] font-bold uppercase tracking-wider text-slate-400"><th className="pb-3">Waktu</th><th className="pb-3">Tinggi & Kapasitas</th><th className="pb-3">Estimasi Luapan</th><th className="pb-3 text-right">Status</th></tr></thead><tbody className="text-[11px]">
                {recentRows.length === 0 ? (
                  <tr><td colSpan={4} className="py-6 text-center text-slate-400">Menunggu data sensor pertama dari ESP32...</td></tr>
                ) : recentRows.map((row, idx) => (
                  <tr key={row.id || idx} className="border-b border-slate-200/40 last:border-0">
                    <td className="py-3 font-medium text-slate-400">{formatTimeOnly(row.created_at)} (t={row.waktu_uji_s}s)</td>
                    <td className="py-3 font-semibold text-slate-700">{row.tinggi_cm.toFixed(1)} cm ({row.kapasitas_persen.toFixed(0)}%)</td>
                    <td className="py-3 text-slate-500">{formatEta(row.eta_detik)}</td>
                    <td className="py-3 text-right"><span className={`rounded-full border px-2.5 py-0.5 text-[9px] font-bold ${getStatusBadgeStyle(row.status_eta)}`}>{row.status_eta}</span></td>
                  </tr>
                ))}
              </tbody></table></div>
            </section>
            <section className="card p-5 sm:p-6">
              <div className="mb-5"><h2 className="section-title">Indeks Peringatan (4 Level)</h2><p className="mt-1 text-xs text-slate-400">Status aktif berdasarkan ETA luapan</p></div>
              <div className="space-y-4">
                {warningLevels.map(([name, range, color]) => {
                  const active = latest.status_eta === name
                  return <div key={name}>
                    <div className="mb-1.5 flex justify-between text-[10px]">
                      <span className={`font-bold ${active ? 'text-slate-900' : 'text-slate-500'}`}>{name} {active ? '• AKTIF' : ''}</span>
                      <span className="font-medium text-slate-400">{range}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/70"><div className={`h-full rounded-full transition-all duration-300 ${color} ${active ? 'w-full' : 'w-0'}`} /></div>
                  </div>
                })}
              </div>
            </section>
          </div>
          <p className="mt-7 text-center text-[10px] text-slate-400">AquaSense Monitoring System • Sinkronisasi Real-Time 1 Detik (ESP32 → MQTT → Firebase)</p>
        </> : activePage === 'monitoring' ? <MonitoringPage data={latest} history={history} /> : activePage === 'prediction' ? <PredictionPage data={latest} history={history} evaluasi={evaluasi} /> : activePage === 'history' ? <HistoryPage history={history} sesiUji={sesiUji} onReset={handleResetSession} resetting={resetStatus === 'loading'} /> : activePage === 'devices' ? <DevicesPage data={latest} deviceStatus={deviceStatus} sesiUji={sesiUji} firebaseConnected={firebaseConnected} onReset={handleResetSession} resetting={resetStatus === 'loading'} /> : <AboutUsPage />}
      </div>
    </main>
  </div>
}

export default App