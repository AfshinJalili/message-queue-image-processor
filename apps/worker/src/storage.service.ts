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

  async onModuleInit() {
    for (const bucket of [ORIGINALS_BUCKET, PROCESSED_BUCKET]) {
      if (!(await this.client.bucketExists(bucket))) {
        await this.client.makeBucket(bucket)
      }
    }
  }

  async getOriginal(key: string): Promise<Buffer> {
    const stream = await this.client.getObject(ORIGINALS_BUCKET, key)
    const chunks: Buffer[] = []
    for await (const chunk of stream) chunks.push(chunk as Buffer)
    return Buffer.concat(chunks)
  }

  async putProcessed(key: string, buffer: Buffer) {
    await this.client.putObject(PROCESSED_BUCKET, key, buffer, buffer.length, {
      'Content-Type': 'image/webp',
    })
  }
}
