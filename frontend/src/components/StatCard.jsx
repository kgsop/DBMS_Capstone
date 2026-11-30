export default function StatCard({ label, value, note, icon: Icon, tone = 'blue' }) {
  return (
    <div className="card flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{label}</p>
        <p className="mt-3 truncate text-2xl font-bold tracking-tight text-ink">{value}</p>
        {note && <p className="mt-1 text-xs text-muted">{note}</p>}
      </div>
      <div className={`icon-tile icon-${tone}`}><Icon size={20} strokeWidth={2} /></div>
    </div>
  );
}
