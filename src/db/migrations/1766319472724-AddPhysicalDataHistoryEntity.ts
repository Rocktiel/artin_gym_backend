import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPhysicalDataHistoryEntity1766319472724 implements MigrationInterface {
    name = 'AddPhysicalDataHistoryEntity1766319472724'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_2d5544d12f3dfdd6c3d66288a4"`);
        await queryRunner.query(`CREATE TABLE "physical_data_history" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "updatedAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "member_id" integer NOT NULL, "tenant_id" integer NOT NULL, "weightKg" numeric(5,2), "heightCm" numeric(5,2), "bodyFatPercentage" numeric(5,2), "muscleMassKg" numeric(5,2), "note" text, CONSTRAINT "PK_598fbadd1ac8bca26edb598bcff" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_698abdba0283616a95cc428186" ON "physical_data_history" ("member_id", "createdAt") `);
        await queryRunner.query(`CREATE INDEX "IDX_4339bf26e68cb91d81c453c71a" ON "entries" ("status", "entry_type", "timestamp_utc", "member_id") `);
        await queryRunner.query(`ALTER TABLE "physical_data_history" ADD CONSTRAINT "FK_c5253093c6baed17ee88bfb2f8c" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "physical_data_history" ADD CONSTRAINT "FK_dba5f7a40df6761667b63a37913" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "physical_data_history" DROP CONSTRAINT "FK_dba5f7a40df6761667b63a37913"`);
        await queryRunner.query(`ALTER TABLE "physical_data_history" DROP CONSTRAINT "FK_c5253093c6baed17ee88bfb2f8c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4339bf26e68cb91d81c453c71a"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_698abdba0283616a95cc428186"`);
        await queryRunner.query(`DROP TABLE "physical_data_history"`);
        await queryRunner.query(`CREATE INDEX "IDX_2d5544d12f3dfdd6c3d66288a4" ON "entries" ("timestamp_utc", "entry_type", "status") `);
    }

}
