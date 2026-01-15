import { MigrationInterface, QueryRunner } from "typeorm";

export class Announcement1768481867975 implements MigrationInterface {
    name = 'Announcement1768481867975'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "announcements" ("id" SERIAL NOT NULL, "tenantId" integer NOT NULL, "title" character varying NOT NULL, "audience" character varying NOT NULL, "description" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_b3ad760876ff2e19d58e05dc8b0" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "announcements"`);
    }

}
