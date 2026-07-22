import { useEffect, useRef, useState } from 'react'
import { ImageJobView } from '@mqip/contracts/browser'
import { listJobs } from '../lib/api'

export type LogTone = 'produce' | 'consume' | 'ack' | 'fail' | 'dlq' | 'system'

export interface LogEntry {
  id: number
  time: string
  text: string
  tone: LogTone
  mine: boolean
}

export interface WorkerActivity {
  workerId: string
  busyJobId: string | null
  lastJobId: string | null
}

interface JobSnapshot {
  status: ImageJobView['status']
  attempts: number
}

function shortId(id: string): string {
  return id.slice(0, 8)
}

function describeChange(
  job: ImageJobView,
  previous: JobSnapshot | undefined,
  mine: boolean,
): { text: string; tone: LogTone } | null {
  const who = mine ? 'you' : `owner ${shortId(job.ownerId)}`
  const name = `#${shortId(job.id)}`
  switch (job.status) {
    case 'queued':
      if (previous && previous.status === 'failed') {
        return { text: `${name} re-enqueued from DLQ by ${who}`, tone: 'produce' }
      }
      if (!previous || previous.status !== 'queued') {
        return { text: `${name} enqueued by ${who} → P${job.partition ?? '?'}`, tone: 'produce' }
      }
      return null
    case 'processing':
      if (previous && previous.status === 'processing' && previous.attempts === job.attempts) {
        return null
      }
      if (job.attempts > 1) {
        return {
          text: `${name} redelivered to ${job.workerId ?? 'worker'} · attempt ${job.attempts}`,
          tone: 'fail',
        }
      }
      return { text: `${name} consumed by ${job.workerId ?? 'worker'}`, tone: 'consume' }
    case 'completed':
      return { text: `${name} completed by ${job.workerId ?? 'worker'} · offset committed`, tone: 'ack' }
    case 'rejected':
      return { text: `${name} rejected by moderation · offset committed`, tone: 'ack' }
    case 'failed':
      return { text: `${name} dead-lettered after ${job.attempts} attempts`, tone: 'dlq' }
  }
}

export function useJobStream(ownerId: string) {
  const [myJobs, setMyJobs] = useState<Record<string, ImageJobView>>({})
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [workers, setWorkers] = useState<Record<string, WorkerActivity>>({})
  const [connected, setConnected] = useState(false)
  const snapshots = useRef(new Map<string, JobSnapshot>())
  const logSeq = useRef(0)

  useEffect(() => {
    let disposed = false

    const loadMine = async () => {
      try {
        const jobs = await listJobs(ownerId)
        if (disposed) return
        setMyJobs(Object.fromEntries(jobs.map((job) => [job.id, job])))
        for (const job of jobs) {
          snapshots.current.set(job.id, { status: job.status, attempts: job.attempts })
        }
      } catch {
        // next SSE open retries
      }
    }

    const source = new EventSource('/api/images/events')
    source.onopen = () => {
      setConnected(true)
      void loadMine()
    }
    source.onerror = () => setConnected(false)
    source.onmessage = (message) => {
      const job = JSON.parse(message.data as string) as ImageJobView
      const mine = job.ownerId === ownerId
      const previous = snapshots.current.get(job.id)

      if (mine) setMyJobs((current) => ({ ...current, [job.id]: job }))

      if (job.workerId) {
        setWorkers((current) => ({
          ...current,
          [job.workerId!]: {
            workerId: job.workerId!,
            busyJobId: job.status === 'processing' ? job.id : null,
            lastJobId: job.id,
          },
        }))
      }

      const change = describeChange(job, previous, mine)
      if (change) {
        const entry: LogEntry = {
          id: logSeq.current++,
          time: new Date().toLocaleTimeString([], { hour12: false }),
          text: change.text,
          tone: change.tone,
          mine,
        }
        setLogs((current) => [entry, ...current].slice(0, 200))
      }
      snapshots.current.set(job.id, { status: job.status, attempts: job.attempts })
    }

    return () => {
      disposed = true
      source.close()
    }
  }, [ownerId])

  return { myJobs, logs, workers, connected }
}
