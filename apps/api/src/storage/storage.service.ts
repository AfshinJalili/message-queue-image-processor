import { Injectable, OnModuleInit } from '@nestjs/common'
import { Client } from 'minio'
import { ORIGINALS_BUCKET, PROCESSED_BUCKET } from '@mqip/contracts'

@Injectable()
export class StorageService implements OnModuleInit {
  private readonly client = new Client({
    endPoint: process.env.MINIO_HOST ?? 'localhost',
    port: Number(process.env.MINIO_PORT ?? 9000),
    useSSL: false,
    accessKey: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
  })

  // Presigned URLs are opened by the browser, so they must be signed against
  // the host-reachable endpoint, not the docker-internal one.
  private readonly presignClient = new Client({
    endPoint: process.env.MINIO_PUBLIC_HOST ?? 'localhost',
    port: Number(process.env.MINIO_PUBLIC_PORT ?? 9000),
    useSSL: false,
    accessKey: process.env.MINIO_ACCESS_KEY ?? 'minioadmin',
    secretKey: process.env.MINIO_SECRET_KEY ?? 'minioadmin',
    // pinned so presigning never issues a region lookup against the
    // host-facing endpoint, which is unreachable from inside the container
    region: 'us-east-1',
  })

  async onModuleInit() {
    for (const bucket of [ORIGINALS_BUCKET, PROCESSED_BUCKET]) {
      if (!(await this.client.bucketExists(bucket))) {
        await this.client.makeBucket(bucket)
      }
    }
  }

  async putOriginal(key: string, buffer: Buffer, contentType: string) {
    await this.client.putObject(ORIGINALS_BUCKET, key, buffer, buffer.length, {
      'Content-Type': contentType,
    })
  }

  async removeOriginal(key: string) {
    await this.client.removeObject(ORIGINALS_BUCKET, key)
  }

  presignedUrl(bucket: string, key: string): Promise<string> {
    return this.presignClient.presignedGetObject(bucket, key, 600)
  }
}
