import { QueueStats } from '@mqip/contracts/browser'

function Tile({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="rounded-lg border border-border bg-bg px-3 py-2">
      <div className={`font-mono text-lg font-bold ${tone}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-wide text-slate-500">{label}</div>
    </div>
  )
}

export function StatTiles({ stats }: { stats: QueueStats | null }) {
  const counts = stats?.statusCounts
  const inFlight = counts ? counts.queued + counts.processing : null
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      <Tile label="In flight" value={inFlight?.toString() ?? '…'} tone="text-cyan-300" />
      <Tile
        label="Completed"
        value={counts?.completed.toString() ?? '…'}
        tone="text-emerald-300"
      />
      <Tile label="Rejected" value={counts?.rejected.toString() ?? '…'} tone="text-slate-300" />
      <Tile label="Dead-letter" value={stats?.dlqSize.toString() ?? '…'} tone="text-rose-300" />
      <Tile
        label="Consumer lag"
        value={stats ? (stats.consumerGroup.totalLag?.toString() ?? 'n/a') : '…'}
        tone="text-amber-300"
      />
      <Tile
        label="Avg work"
        value={
          stats
            ? stats.avgProcessingMs === null
              ? 'n/a'
              : `${(stats.avgProcessingMs / 1000).toFixed(1)}s`
            : '…'
        }
        tone="text-indigo-300"
      />
    </div>
  )
}
