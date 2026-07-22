import { useRef, useState } from 'react'
import { ImageJobView } from '@mqip/contracts/browser'
import { ControlBar } from './ControlBar'
import { DlqPanel } from './DlqPanel'
import { AckLifecycle, OrderingTable } from './Education'
import { EventLog } from './EventLog'
import { JobCard } from './JobCard'
import { PartitionLanes } from './PartitionLanes'
import { StatTiles } from './StatTiles'
import { ownerIdFromStorage } from '../lib/api'
import { useJobStream } from './useJobStream'
import { useStats } from './useStats'
import { WorkerCards } from './WorkerCards'

export function Dashboard() {
  const ownerId = useRef(ownerIdFromStorage()).current
  const { myJobs, logs, workers, connected } = useJobStream(ownerId)
  const stats = useStats()
  const [acceptedInMs, setAcceptedInMs] = useState<Record<string, number>>({})

  const jobs = Object.values(myJobs).sort(
    (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  )
  const latest = jobs.at(-1)

  return (
    <section id="dashboard" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-400">
          Live dashboard
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Push real jobs. Watch Kafka deal with them.
        </h2>
        <p className="mt-4 text-lg text-slate-400">
          Everything below is the real pipeline: uploads land on a 6-partition Kafka topic, three
          worker replicas compete to process them, and failures retry with backoff before hitting
          the dead-letter queue. Pick a failure scenario and see the guarantees hold.
        </p>
      </div>

      <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-surface">
        <ControlBar
          ownerId={ownerId}
          onAccepted={(jobId, ms) => setAcceptedInMs((prev) => ({ ...prev, [jobId]: ms }))}
        />

        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-5">
            <PartitionLanes jobs={jobs} stats={stats} />
            <WorkerCards stats={stats} activity={workers} />
            <DlqPanel myJobs={jobs} stats={stats} />
            <StatTiles stats={stats} />
          </div>
          <div className="h-[420px] lg:h-auto">
            <EventLog logs={logs} connected={connected} />
          </div>
        </div>
      </div>

      {latest && (
        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <AckLifecycle job={latest} />
          <OrderingTable jobs={jobs} />
        </div>
      )}

      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">Your jobs</h3>
          <a
            href="http://localhost:18080"
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-indigo-400 hover:text-indigo-300"
          >
            Inspect Kafka UI ↗
          </a>
        </div>
        {jobs.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-border bg-surface/40 p-8 text-center text-sm text-slate-500">
            No jobs yet. Upload several images to reveal keyed ordering.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {[...jobs].reverse().map((job: ImageJobView) => (
              <JobCard key={job.id} job={job} acceptedInMs={acceptedInMs[job.id]} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
