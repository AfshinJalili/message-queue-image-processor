import {
  FailureScenario,
  ImageJobView,
  ModerationChoice,
  QueueStats,
} from '@mqip/contracts/browser'

export function ownerIdFromStorage(): string {
  let id = localStorage.getItem('ownerId')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('ownerId', id)
  }
  return id
}

export async function listJobs(ownerId: string): Promise<ImageJobView[]> {
  const response = await fetch(`/api/images?ownerId=${ownerId}`)
  if (!response.ok) throw new Error(`failed to load jobs (${response.status})`)
  return (await response.json()) as ImageJobView[]
}

export async function uploadImage(input: {
  file: File
  ownerId: string
  scenario: FailureScenario
  moderation: ModerationChoice
}): Promise<{ jobId: string; acceptedInMs: number }> {
  const startedAt = performance.now()
  const form = new FormData()
  form.append('file', input.file)
  form.append('ownerId', input.ownerId)
  form.append('scenario', input.scenario)
  form.append('moderation', input.moderation)
  const response = await fetch('/api/images', { method: 'POST', body: form })
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { message?: string }
    throw new Error(body.message ?? `upload failed (${response.status})`)
  }
  const { jobId } = (await response.json()) as { jobId: string }
  return { jobId, acceptedInMs: Math.round(performance.now() - startedAt) }
}

export async function retryJob(id: string): Promise<void> {
  const response = await fetch(`/api/images/${id}/retry`, { method: 'POST' })
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { message?: string }
    throw new Error(body.message ?? `retry failed (${response.status})`)
  }
}

export async function fetchStats(): Promise<QueueStats> {
  const response = await fetch('/api/stats')
  if (!response.ok) throw new Error(`failed to load stats (${response.status})`)
  return (await response.json()) as QueueStats
}
