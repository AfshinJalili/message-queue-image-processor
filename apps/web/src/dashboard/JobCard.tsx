import { ImageJobView } from '@mqip/contracts/browser'
import { StatusBadge } from './StatusBadge'

function formatTimestamp(iso: string | null): string {
  return iso ? new Date(iso).toLocaleTimeString() : '—'
}

export function JobCard({ job, acceptedInMs }: { job: ImageJobView; acceptedInMs?: number }) {
  return (
    <article className="rounded-2xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={job.status} />
        <code className="font-mono text-xs text-slate-400">{job.id}</code>
        {acceptedInMs !== undefined && (
          <span className="ml-auto font-mono text-[11px] text-emerald-300">
            accepted in {acceptedInMs} ms
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
        {[
          ['scenario', job.scenario],
          ['moderation', `${job.moderation} (simulated)`],
          ['deliveries', String(job.attempts)],
          ['kafka location', `P${job.partition ?? '?'} · offset ${job.offset ?? '?'}`],
          ['worker', job.workerId ?? '—'],
          [
            'timeline',
            `${formatTimestamp(job.createdAt)} → ${formatTimestamp(job.processingStartedAt)} → ${formatTimestamp(job.finishedAt)}`,
          ],
        ].map(([term, value]) => (
          <div key={term}>
            <dt className="text-[10px] uppercase tracking-wide text-slate-500">{term}</dt>
            <dd className="mt-0.5 font-mono text-slate-300">{value}</dd>
          </div>
        ))}
      </dl>

      {job.scenario === 'crash-once' && job.attempts > 1 && (
        <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
          Redelivery observed: attempt 1 finished the work but crashed before ack; attempt{' '}
          {job.attempts} handled the same offset again.
        </p>
      )}
      {job.status === 'failed' && (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/5 px-3 py-2 text-[11px] leading-relaxed text-rose-200">
          Dead-lettered after {job.attempts} attempts: {job.error}
        </p>
      )}
      {job.status === 'rejected' && (
        <p className="mt-3 rounded-lg border border-border bg-bg px-3 py-2 text-[11px] leading-relaxed text-slate-400">
          Rejected by simulated content moderation; no output is exposed.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-4">
        <figure>
          <img
            src={job.originalUrl}
            alt="Original upload"
            className="h-32 w-32 rounded-lg border border-border object-cover"
          />
          <figcaption className="mt-1 text-center font-mono text-[10px] text-slate-500">
            original
          </figcaption>
        </figure>
        {job.processedUrl && (
          <figure>
            <img
              src={job.processedUrl}
              alt="Processed result"
              className="h-32 w-32 rounded-lg border border-border object-cover"
            />
            <figcaption className="mt-1 text-center font-mono text-[10px] text-slate-500">
              ≤1280² · grayscale · webp
            </figcaption>
          </figure>
        )}
      </div>
    </article>
  )
}
