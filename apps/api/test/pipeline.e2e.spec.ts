import { randomUUID } from 'crypto'
import sharp from 'sharp'
import { Kafka } from 'kafkajs'
import { Client } from 'minio'
import { DLQ_TOPIC, ImageJobDlqEvent, PROCESSED_BUCKET } from '@mqip/contracts'

const API = process.env.API_URL ?? 'http://localhost:3000'
const KAFKA_BROKER = process.env.KAFKA_EXTERNAL_BROKER ?? 'localhost:19094'
const objectStorage = new Client({
  endPoint: process.env.MINIO_EXTERNAL_HOST ?? 'localhost',
  port: Number(process.env.MINIO_EXTERNAL_PORT ?? 9000),
  useSSL: false,
  accessKey: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
  secretKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
})

type JobView = {
  id: string
  status: string
  attempts: number
  partition: number | null
  workerId: string | null
  error: string | null
  processedUrl: string | null
  originalUrl: string
  createdAt: string
  finishedAt: string | null
}

async function makeImage(): Promise<Buffer> {
  return sharp({ create: { width: 2000, height: 1000, channels: 3, background: 'green' } })
    .jpeg()
    .toBuffer()
}

async function upload(
  ownerId: string,
  scenario: string,
  moderation = 'approve',
): Promise<string> {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(await makeImage())], { type: 'image/jpeg' }), 'test.jpg')
  form.append('ownerId', ownerId)
  form.append('scenario', scenario)
  form.append('moderation', moderation)
  const res = await fetch(`${API}/api/images`, { method: 'POST', body: form })
  expect(res.status).toBe(202)
  const { jobId } = (await res.json()) as { jobId: string }
  return jobId
}

async function getJob(id: string): Promise<JobView> {
  const res = await fetch(`${API}/api/images/${id}`)
  expect(res.ok).toBe(true)
  return (await res.json()) as JobView
}

async function waitForTerminal(id: string, timeoutMs = 90000): Promise<JobView> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const job = await getJob(id)
    if (['completed', 'failed', 'rejected'].includes(job.status)) return job
    if (Date.now() > deadline) throw new Error(`job ${id} stuck in ${job.status}`)
    await new Promise((r) => setTimeout(r, 1000))
  }
}

async function processedObjectsFor(jobId: string): Promise<string[]> {
  const names: string[] = []
  const objects = objectStorage.listObjectsV2(PROCESSED_BUCKET, `${jobId}.webp`, true)
  for await (const object of objects) {
    if (object.name) names.push(object.name)
  }
  return names
}

describe('image pipeline e2e (compose stack must be running)', () => {
  it('normal upload completes with a processed webp', async () => {
    const jobId = await upload(randomUUID(), 'normal')
    const job = await waitForTerminal(jobId)
    expect(job.status).toBe('completed')
    expect(job.attempts).toBe(1)
    expect(job.processedUrl).toContain('.webp')

    const processed = await fetch(job.processedUrl!)
    expect(processed.ok).toBe(true)
    const meta = await sharp(Buffer.from(await processed.arrayBuffer())).metadata()
    expect(meta.format).toBe('webp')
    expect(meta.width).toBe(1280)
  })

  it('moderation reject ends as rejected without processed output', async () => {
    const jobId = await upload(randomUUID(), 'normal', 'reject')
    const job = await waitForTerminal(jobId)
    expect(job.status).toBe('rejected')
    expect(job.processedUrl).toBeNull()
  })

  it('crash-once is redelivered and completes (at-least-once)', async () => {
    const jobId = await upload(randomUUID(), 'crash-once')
    const job = await waitForTerminal(jobId)
    expect(job.status).toBe('completed')
    expect(job.attempts).toBeGreaterThanOrEqual(2)
    expect(job.processedUrl).toContain('.webp')
    expect(await processedObjectsFor(jobId)).toEqual([`${jobId}.webp`])
  })

  it('always-fail exhausts retries, lands in DLQ, job marked failed', async () => {
    const jobId = await upload(randomUUID(), 'always-fail')
    const job = await waitForTerminal(jobId)
    expect(job.status).toBe('failed')
    expect(job.attempts).toBe(3)
    expect(job.error).toContain('always-fail')

    const kafka = new Kafka({ clientId: 'e2e', brokers: [KAFKA_BROKER] })
    const consumer = kafka.consumer({ groupId: `e2e-${randomUUID()}` })
    await consumer.connect()
    await consumer.subscribe({ topic: DLQ_TOPIC, fromBeginning: true })
    const found = await new Promise<ImageJobDlqEvent>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('DLQ message not found')), 30000)
      consumer.run({
        eachMessage: async ({ message }) => {
          const event = JSON.parse(message.value!.toString()) as ImageJobDlqEvent
          if (event.jobId === jobId) {
            clearTimeout(timer)
            resolve(event)
          }
        },
      })
    })
    await consumer.disconnect()
    expect(found.attempts).toBe(3)
    expect(found.error).toContain('always-fail')
  })

  it('same owner keeps ordering: jobs land on the same partition', async () => {
    const ownerId = randomUUID()
    const ids = [
      await upload(ownerId, 'normal'),
      await upload(ownerId, 'normal'),
      await upload(ownerId, 'normal'),
    ]
    const jobs = await Promise.all(ids.map((id) => waitForTerminal(id)))
    expect(new Set(jobs.map((j) => j.partition)).size).toBe(1)
    expect(jobs.every((j) => j.status === 'completed')).toBe(true)
    expect(jobs.map((job) => Number(job.offset))).toEqual(
      [...jobs].map((job) => Number(job.offset)).sort((left, right) => left - right),
    )
    expect(jobs.map((job) => new Date(job.finishedAt!).getTime())).toEqual(
      [...jobs]
        .map((job) => new Date(job.finishedAt!).getTime())
        .sort((left, right) => left - right),
    )
  })
})
