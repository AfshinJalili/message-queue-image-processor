import { useState } from 'react'
import { RotateCcwIcon, SkullIcon } from 'lucide-react'
import { ImageJobView, QueueStats } from '@mqip/contracts/browser'
import { retryJob } from '../lib/api'

interface Props {
  myJobs: ImageJobView[]
  stats: QueueStats | null
}

export function DlqPanel({ myJobs, stats }: Props) {
  const [retrying, setRetrying] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const deadLettered = myJobs.filter((job) => job.status === 'failed')

  async function retry(id: string) {
    setRetrying(id)
    setError(null)
    try {
      await retryJob(id)
    } catch (caught) {
      setError((caught as Error).message)
    } finally {
      setRetrying(null)
    }
  }

  return (
    <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
      <div className="flex items-center gap-2">
        <SkullIcon className="h-4 w-4 text-rose-400" />
        <span className="text-xs font-semibold text-rose-200">Dead-letter queue</span>
        <span className="ml-auto font-mono text-xs text-rose-300">
          {stats ? `${stats.dlqSize} cluster-wide` : '…'}
        </span>
      </div>
      <div className="mt-3 space-y-1.5">
        {deadLettered.length === 0 ? (
          <span className="font-mono text-[11px] text-slate-600">
            none of your jobs are poisoned
          </span>
        ) : (
          deadLettered.map((job) => (
            <div
              key={job.id}
              className="flex items-center gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-2 py-1.5"
            >
              <span className="font-mono text-[10px] text-rose-300" title={job.error ?? undefined}>
                #{job.id.slice(0, 8)} · failed {job.attempts}×
              </span>
              <button
                onClick={() => retry(job.id)}
                disabled={retrying === job.id}
                className="ml-auto inline-flex items-center gap-1 rounded border border-rose-500/40 px-1.5 py-0.5 font-mono text-[10px] text-rose-200 hover:bg-rose-500/20 disabled:opacity-40"
              >
                <RotateCcwIcon className="h-3 w-3" />
                {retrying === job.id ? 'retrying…' : 'retry'}
              </button>
            </div>
          ))
        )}
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        Retry re-enqueues the job with its original scenario — an always-fail job will come right
        back here. That is the point.
      </p>
      {error && <p className="mt-1 text-[11px] text-rose-400">{error}</p>}
    </div>
  )
}
