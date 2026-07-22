import { ORIGINALS_BUCKET, PROCESSED_BUCKET } from '@mqip/contracts'
import { Client } from 'minio'

export function createObjectStorageClient(publicFacing = false): Client {
  return new Client({
    endPoint: publicFacing
      ? (process.env.MINIO_PUBLIC_HOST ?? 'localhost')
      : (process.env.MINIO_HOST ?? 'localhost'),
    port: Number(
      publicFacing ? (process.env.MINIO_PUBLIC_PORT ?? 9000) : (process.env.MINIO_PORT ?? 9000),
    ),
    useSSL: false,
    accessKey: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
    // Public presigning happens against a host-facing endpoint that the
    // container cannot query for its region.
    ...(publicFacing ? { region: 'us-east-1' } : {}),
  })
}

export async function ensureObjectStorageBuckets(client: Client): Promise<void> {
  for (const bucket of [ORIGINALS_BUCKET, PROCESSED_BUCKET]) {
    if (!(await client.bucketExists(bucket))) {
      await client.makeBucket(bucket)
    }
  }
}
