import { CpuIcon } from 'lucide-react'
import { QueueStats } from '@mqip/contracts/browser'
import { WorkerActivity } from './useJobStream'

interface Props {
  stats: QueueStats | null
  activity: Record<string, WorkerActivity>
}

const RECENTLY_ACTIVE_MS = 10 * 60 * 1000

export function WorkerCards({ stats, activity }: Props) {
  const recentWorkers =
    stats?.workers.filter(
      (w) =>
        w.lastFinishedAt && Date.now() - new Date(w.lastFinishedAt).getTime() < RECENTLY_ACTIVE_MS,
    ) ?? []
  const workerIds = [
    ...new Set([...recentWorkers.map((w) => w.workerId), ...Object.keys(activity)]),
  ].sort()

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300">
          Consumer group <code className="text-emerald-300">image-workers</code>
        </span>
        <span className="font-mono text-[11px] text-slate-500">
          3 replicas competing for partitions
        </span>
      </div>
      {workerIds.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface/40 p-4 text-center font-mono text-[11px] text-slate-600">
          no worker activity observed yet — send a job
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {workerIds.map((workerId) => {
            const worker = stats?.workers.find((w) => w.workerId === workerId)
            const act = activity[workerId]
            const busy = Boolean(act?.busyJobId)
            return (
              <div
                key={workerId}
                className={`rounded-xl border p-4 transition-colors ${
                  busy ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-border bg-surface'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                      busy ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-700/60 text-slate-400'
                    }`}
                  >
                    <CpuIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="font-mono text-xs font-semibold text-white">{workerId}</div>
                    <div className="text-[10px] text-slate-500">
                      {busy ? 'processing' : 'idle · polling'}
                    </div>
                  </div>
                </div>

                <div className="mt-3 h-8 rounded-md border border-dashed border-border bg-bg/60 px-2">
                  <div className="flex h-full items-center">
                    {busy ? (
                      <span className="truncate font-mono text-[11px] text-emerald-300">
                        #{act!.busyJobId!.slice(0, 8)}
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-slate-600">—</span>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex justify-between text-[10px] text-slate-500">
                  <span>
                    done <span className="font-mono text-slate-300">{worker?.processed ?? 0}</span>
                  </span>
                  <span>
                    to DLQ <span className="font-mono text-rose-300">{worker?.failed ?? 0}</span>
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
