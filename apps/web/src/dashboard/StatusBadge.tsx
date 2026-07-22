import { JobStatus } from '@mqip/contracts/browser'

const styles: Record<JobStatus, string> = {
  queued: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  processing: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  completed: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  failed: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  rejected: 'border-slate-500/40 bg-slate-500/10 text-slate-300',
}

export function StatusBadge({ status }: { status: JobStatus }) {
  return (
    <span
      className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${styles[status]}`}
    >
      {status}
    </span>
  )
}
