import { useCallback, useEffect, useRef, useState } from 'react'

type JobView = {
  id: string
  ownerId: string
  status: 'queued' | 'processing' | 'completed' | 'failed' | 'rejected'
  attempts: number
  partition: number | null
  offset: string | null
  workerId: string | null
  error: string | null
  scenario: string
  moderation: string
  createdAt: string
  processingStartedAt: string | null
  finishedAt: string | null
  originalUrl: string
  processedUrl: string | null
}

const TERMINAL = ['completed', 'failed', 'rejected']

function ownerIdFromStorage(): string {
  let id = localStorage.getItem('ownerId')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('ownerId', id)
  }
  return id
}

function jobIdsFromStorage(): string[] {
  return JSON.parse(localStorage.getItem('jobIds') ?? '[]')
}

function time(iso: string | null): string {
  return iso ? new Date(iso).toLocaleTimeString() : '—'
}

export default function App() {
  const ownerId = useRef(ownerIdFromStorage()).current
  const [jobIds, setJobIds] = useState<string[]>(jobIdsFromStorage)
  const [jobs, setJobs] = useState<Record<string, JobView>>({})
  const [files, setFiles] = useState<FileList | null>(null)
  const [scenario, setScenario] = useState('normal')
  const [moderation, setModeration] = useState('approve')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const refresh = useCallback(async () => {
    const pending = jobIds.filter((id) => {
      const job = jobs[id]
      return !job || !TERMINAL.includes(job.status)
    })
    const results = await Promise.all(
      pending.map(async (id) => {
        const res = await fetch(`/api/images/${id}`)
        return res.ok ? ((await res.json()) as JobView) : null
      }),
    )
    const updates: Record<string, JobView> = {}
    for (const job of results) if (job) updates[job.id] = job
    if (Object.keys(updates).length) setJobs((prev) => ({ ...prev, ...updates }))
  }, [jobIds, jobs])

  useEffect(() => {
    const timer = setInterval(refresh, 1000)
    refresh()
    return () => clearInterval(timer)
  }, [refresh])

  async function upload() {
    if (!files?.length) return
    setUploading(true)
    setUploadError(null)
    const newIds: string[] = []
    try {
      for (const file of Array.from(files)) {
        const form = new FormData()
        form.append('file', file)
        form.append('ownerId', ownerId)
        form.append('scenario', scenario)
        form.append('moderation', moderation)
        const res = await fetch('/api/images', { method: 'POST', body: form })
        if (!res.ok) {
          const body = await res.json().catch(() => ({}))
          throw new Error(body.message ?? `upload failed (${res.status})`)
        }
        const { jobId } = await res.json()
        newIds.push(jobId)
      }
    } catch (err) {
      setUploadError((err as Error).message)
    } finally {
      if (newIds.length) {
        const all = [...newIds.reverse(), ...jobIds]
        setJobIds(all)
        localStorage.setItem('jobIds', JSON.stringify(all))
      }
      setFiles(null)
      if (fileInput.current) fileInput.current.value = ''
      setUploading(false)
    }
  }

  function clearJobs() {
    setJobIds([])
    setJobs({})
    localStorage.setItem('jobIds', '[]')
  }

  return (
    <main>
      <header>
        <h1>Message Queue Image Processor</h1>
        <p>
          Kafka-backed async image pipeline — keyed partition ordering, consumer groups,
          at-least-once redelivery, retries, DLQ.
        </p>
        <p className="owner">
          ownerId (Kafka message key): <code>{ownerId}</code>
        </p>
      </header>

      <section className="upload-panel">
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => setFiles(e.target.files)}
        />
        <label>
          Failure scenario
          <select value={scenario} onChange={(e) => setScenario(e.target.value)}>
            <option value="normal">normal</option>
            <option value="crash-once">crash-once (crash before ack)</option>
            <option value="always-fail">always-fail (→ DLQ)</option>
          </select>
        </label>
        <label>
          Moderation (simulated)
          <select value={moderation} onChange={(e) => setModeration(e.target.value)}>
            <option value="approve">approve</option>
            <option value="reject">reject</option>
          </select>
        </label>
        <button onClick={upload} disabled={uploading || !files?.length}>
          {uploading ? 'Uploading…' : `Upload${files?.length ? ` (${files.length})` : ''}`}
        </button>
        {jobIds.length > 0 && (
          <button className="secondary" onClick={clearJobs}>
            Clear list
          </button>
        )}
        {uploadError && <p className="error">{uploadError}</p>}
      </section>

      <section className="jobs">
        {jobIds.length === 0 && <p className="empty">No jobs yet. Upload images to start.</p>}
        {jobIds.map((id) => {
          const job = jobs[id]
          if (!job) {
            return (
              <article key={id} className="job">
                <span className="badge queued">loading…</span> <code>{id}</code>
              </article>
            )
          }
          return (
            <article key={id} className="job">
              <div className="job-head">
                <span className={`badge ${job.status}`}>{job.status}</span>
                <code>{job.id}</code>
              </div>
              <dl>
                <div>
                  <dt>scenario</dt>
                  <dd>{job.scenario}</dd>
                </div>
                <div>
                  <dt>moderation</dt>
                  <dd>{job.moderation}</dd>
                </div>
                <div>
                  <dt>attempts</dt>
                  <dd>{job.attempts}</dd>
                </div>
                <div>
                  <dt>partition / offset</dt>
                  <dd>
                    {job.partition ?? '—'} / {job.offset ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt>worker</dt>
                  <dd>{job.workerId ?? '—'}</dd>
                </div>
                <div>
                  <dt>timeline</dt>
                  <dd>
                    queued {time(job.createdAt)} → started {time(job.processingStartedAt)} →
                    finished {time(job.finishedAt)}
                  </dd>
                </div>
              </dl>
              {job.status === 'failed' && (
                <p className="error">
                  Sent to DLQ after {job.attempts} attempts: {job.error}
                </p>
              )}
              {job.status === 'rejected' && (
                <p className="warn">Rejected by (simulated) content moderation.</p>
              )}
              <div className="previews">
                <figure>
                  <img src={job.originalUrl} alt="original" />
                  <figcaption>original</figcaption>
                </figure>
                {job.processedUrl && (
                  <figure>
                    <img src={job.processedUrl} alt="processed" />
                    <figcaption>processed (≤1280², grayscale, webp)</figcaption>
                  </figure>
                )}
              </div>
            </article>
          )
        })}
      </section>
    </main>
  )
}
