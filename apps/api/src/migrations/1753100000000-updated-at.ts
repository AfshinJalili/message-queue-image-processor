import { MigrationInterface, QueryRunner } from 'typeorm'

export class UpdatedAt1753100000000 implements MigrationInterface {
  name = 'UpdatedAt1753100000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "jobs" ADD COLUMN "updatedAt" timestamptz NOT NULL DEFAULT now()`,
    )
    await queryRunner.query(`CREATE INDEX "idx_jobs_updated_at" ON "jobs" ("updatedAt")`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_jobs_updated_at"`)
    await queryRunner.query(`ALTER TABLE "jobs" DROP COLUMN "updatedAt"`)
  }
}
