import { ImageJobView, isTerminalJobStatus } from '@mqip/contracts/browser'
import { StatusBadge } from './StatusBadge'

function shortId(id: string): string {
  return id.slice(0, 8)
}

export function AckLifecycle({ job }: { job: ImageJobView }) {
  const consumed = job.attempts > 0
  const redeliveryExpected = job.scenario === 'crash-once'
  const redelivered = job.attempts > 1
  const terminal = isTerminalJobStatus(job.status)

  const steps = [
    {
      label: 'Enqueued',
      detail: `P${job.partition ?? '?'} · offset ${job.offset ?? '?'}`,
      done: true,
    },
    {
      label: 'Consumed',
      detail: consumed
        ? `${job.workerId ?? 'worker'} · attempt ${job.attempts}`
        : 'waiting for worker',
      done: consumed,
    },
    {
      label: 'Work durable',
      detail: terminal ? job.status : consumed ? 'processing before ack' : 'not started',
      done: terminal,
    },
    ...(redeliveryExpected
      ? [
          {
            label: 'Redelivered',
            detail: redelivered ? `${job.attempts} attempts observed` : 'crash before ack pending',
            done: redelivered,
          },
        ]
      : []),
    {
      label: job.status === 'failed' ? 'DLQ + ack' : 'Offset committed',
      detail: terminal ? 'message no longer owed' : 'only after durable outcome',
      done: terminal,
    },
  ]

  return (
    <div className="rounded-xl border border-border bg-bg p-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">Ack lifecycle · latest job</h3>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500">
            {shortId(job.id)} · {job.scenario}
          </p>
        </div>
        <StatusBadge status={job.status} />
      </div>
      <ol className="mt-4 grid gap-2 sm:grid-cols-5">
        {steps.map((step, index) => (
          <li
            key={step.label}
            className={`rounded-lg border p-2.5 ${
              step.done ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-border bg-surface/40'
            }`}
          >
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
                step.done ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'
              }`}
            >
              {step.done ? '✓' : index + 1}
            </span>
            <div className="mt-1.5 text-xs font-semibold text-slate-200">{step.label}</div>
            <div className="mt-0.5 font-mono text-[10px] leading-relaxed text-slate-500">
              {step.detail}
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}

export function OrderingTable({ jobs }: { jobs: ImageJobView[] }) {
  const submitted = [...jobs].sort(
    (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
  )
  const completed = submitted
    .filter((job) => job.finishedAt)
    .sort(
      (left, right) => new Date(left.finishedAt!).getTime() - new Date(right.finishedAt!).getTime(),
    )
  const completionRank = new Map(completed.map((job, index) => [job.id, index + 1]))

  if (!submitted.length) return null

  return (
    <div className="rounded-xl border border-border bg-bg p-4">
      <h3 className="text-sm font-semibold text-white">Upload order vs completion order</h3>
      <p className="mt-0.5 text-[11px] text-slate-500">
        Rows share your owner key, so completion should follow submission within the lane.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left font-mono text-[11px]">
          <thead>
            <tr className="text-[10px] uppercase tracking-wide text-slate-500">
              <th className="py-1.5 pr-4 font-medium">Submitted</th>
              <th className="py-1.5 pr-4 font-medium">Job</th>
              <th className="py-1.5 pr-4 font-medium">Kafka location</th>
              <th className="py-1.5 font-medium">Completed</th>
            </tr>
          </thead>
          <tbody>
            {submitted.map((job, index) => (
              <tr key={job.id} className="border-t border-border/60 text-slate-300">
                <td className="py-1.5 pr-4 text-slate-400">#{index + 1}</td>
                <td className="py-1.5 pr-4">{shortId(job.id)}</td>
                <td className="py-1.5 pr-4 text-slate-400">
                  P{job.partition ?? '?'} · o{job.offset ?? '?'}
                </td>
                <td className="py-1.5">
                  {completionRank.get(job.id) ? `#${completionRank.get(job.id)}` : job.status}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
