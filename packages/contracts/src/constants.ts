export const IMAGE_JOBS_TOPIC = 'image-jobs'
export const IMAGE_JOBS_PARTITIONS = 6
export const DLQ_TOPIC = 'image-processing.dlq'
export const WORKERS_GROUP_ID = 'image-workers'

export const ORIGINALS_BUCKET = 'originals'
export const PROCESSED_BUCKET = 'processed'

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
export const MAX_PIXELS = 50_000_000

export const MAX_ATTEMPTS = 3
export const RETRY_BACKOFF_MS = [1000, 2000]
