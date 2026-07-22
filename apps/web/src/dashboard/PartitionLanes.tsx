import { AnimatePresence, motion } from 'framer-motion'
import { IMAGE_JOBS_PARTITIONS, ImageJobView, QueueStats } from '@mqip/contracts/browser'

const partitionIds = Array.from({ length: IMAGE_JOBS_PARTITIONS }, (_, index) => index)

const chipStyles: Record<string, string> = {
  queued: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200',
  processing: 'border-amber-500/50 bg-amber-500/10 text-amber-300',
  completed: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  failed: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  rejected: 'border-slate-500/40 bg-slate-500/10 text-slate-400',
}

interface Props {
  jobs: ImageJobView[]
  stats: QueueStats | null
}

export function PartitionLanes({ jobs, stats }: Props) {
  return (
    <div className="rounded-xl border border-border bg-bg p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-300">
          Topic <code className="text-cyan-300">image-jobs</code> · {IMAGE_JOBS_PARTITIONS}{' '}
          partitions
        </span>
        <span className="font-mono text-[11px] text-slate-500">
          your key colours one lane · lag from the consumer group
        </span>
      </div>
      <div className="mt-3 space-y-1.5">
        {partitionIds.map((partition) => {
          const laneJobs = jobs.filter((job) => job.partition === partition)
          const laneStats = stats?.partitions.find((p) => p.partition === partition)
          const active = laneJobs.length > 0
          return (
            <div
              key={partition}
              className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                active ? 'border-indigo-500/40 bg-indigo-500/5' : 'border-border/60'
              }`}
            >
              <span
                className={`w-7 shrink-0 font-mono text-[11px] font-semibold ${
                  active ? 'text-indigo-300' : 'text-slate-600'
                }`}
              >
                P{partition}
              </span>
              <div className="flex min-h-[26px] flex-1 flex-wrap items-center gap-1.5">
                <AnimatePresence mode="popLayout">
                  {laneJobs.map((job, index) => (
                    <motion.span
                      key={job.id}
                      layout
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ duration: 0.18 }}
                      title={`${job.id} · ${job.status}${job.attempts > 1 ? ` · attempt ${job.attempts}` : ''}`}
                      className={`rounded-md border px-1.5 py-0.5 font-mono text-[10px] ${chipStyles[job.status]}`}
                    >
                      #{index + 1}·o{job.offset ?? '?'}
                    </motion.span>
                  ))}
                </AnimatePresence>
                {laneJobs.length === 0 && (
                  <span className="font-mono text-[10px] text-slate-700">empty</span>
                )}
              </div>
              <span
                className={`shrink-0 font-mono text-[10px] ${
                  laneStats?.lag ? 'text-amber-300' : 'text-slate-600'
                }`}
              >
                lag {laneStats ? (laneStats.lag ?? '?') : '…'}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
