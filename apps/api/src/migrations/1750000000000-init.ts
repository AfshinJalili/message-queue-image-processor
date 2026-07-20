import { MigrationInterface, QueryRunner } from 'typeorm'

export class Init1750000000000 implements MigrationInterface {
  name = 'Init1750000000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "jobs" (
        "id" uuid PRIMARY KEY,
        "ownerId" varchar NOT NULL,
        "status" varchar NOT NULL DEFAULT 'queued',
        "attempts" int NOT NULL DEFAULT 0,
        "originalKey" varchar NOT NULL,
        "processedKey" varchar,
        "contentType" varchar NOT NULL,
        "sizeBytes" int NOT NULL,
        "scenario" varchar NOT NULL,
        "moderation" varchar NOT NULL,
        "partition" int,
        "offset" varchar,
        "workerId" varchar,
        "error" text,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        "processingStartedAt" timestamptz,
        "finishedAt" timestamptz
      )
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "jobs"`)
  }
}
