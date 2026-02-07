import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTrainers1766172978194 implements MigrationInterface {
    name = 'AddTrainers1766172978194'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "trainers" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "updatedAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "tenant_id" integer NOT NULL, "user_id" integer NOT NULL, "first_name" character varying(100) NOT NULL, "last_name" character varying(100) NOT NULL, "phoneNumber" character varying(20), "status" character varying(50) NOT NULL DEFAULT 'active', CONSTRAINT "PK_198da56395c269936d351ab774b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "members" ADD "trainer_id" integer`);
        await queryRunner.query(`ALTER TABLE "trainers" ADD CONSTRAINT "FK_39426d6f0933bee1def0f83eca2" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "trainers" ADD CONSTRAINT "FK_4dcc4888f0b9ac51441d771ad1e" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "members" ADD CONSTRAINT "FK_5f40d00912d33392838c15008b7" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "members" DROP CONSTRAINT "FK_5f40d00912d33392838c15008b7"`);
        await queryRunner.query(`ALTER TABLE "trainers" DROP CONSTRAINT "FK_4dcc4888f0b9ac51441d771ad1e"`);
        await queryRunner.query(`ALTER TABLE "trainers" DROP CONSTRAINT "FK_39426d6f0933bee1def0f83eca2"`);
        await queryRunner.query(`ALTER TABLE "members" DROP COLUMN "trainer_id"`);
        await queryRunner.query(`DROP TABLE "trainers"`);
    }

}
