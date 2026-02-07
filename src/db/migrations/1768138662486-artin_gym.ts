import { MigrationInterface, QueryRunner } from "typeorm";

export class ArtinGym1768138662486 implements MigrationInterface {
    name = 'ArtinGym1768138662486'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "announcements" ("id" SERIAL NOT NULL, "tenantId" integer NOT NULL, "title" character varying NOT NULL, "audience" character varying NOT NULL, "description" text NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_b3ad760876ff2e19d58e05dc8b0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "exercises" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "updatedAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "name" character varying NOT NULL, "category_id" integer NOT NULL, CONSTRAINT "PK_c4c46f5fa89a58ba7c2d894e3c3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "workout_categories" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "updatedAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "name" character varying NOT NULL, CONSTRAINT "PK_b831918f0ae12ec56cb593c6382" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."member_workout_plans_period_enum" AS ENUM('weekly', 'monthly')`);
        await queryRunner.query(`CREATE TABLE "member_workout_plans" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "updatedAt" TIMESTAMP NOT NULL DEFAULT ('now'::text)::timestamp(6) with time zone, "member_id" integer NOT NULL, "trainer_id" integer NOT NULL, "exercise_id" integer NOT NULL, "sets" integer NOT NULL, "reps" integer NOT NULL, "period" "public"."member_workout_plans_period_enum" NOT NULL DEFAULT 'weekly', "assignedDate" date, CONSTRAINT "PK_945a951632de46abe135f432ce4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "members" ADD "gender" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "exercises" ADD CONSTRAINT "FK_38c6a6434a839fa596ddd7f2e05" FOREIGN KEY ("category_id") REFERENCES "workout_categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_a4f71f364b83020d89bb046fabd" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_6028bd0986c93f8614dffe0c15a" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_434d9aa6a85d7a8021acb9d2a9f" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_434d9aa6a85d7a8021acb9d2a9f"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_6028bd0986c93f8614dffe0c15a"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_a4f71f364b83020d89bb046fabd"`);
        await queryRunner.query(`ALTER TABLE "exercises" DROP CONSTRAINT "FK_38c6a6434a839fa596ddd7f2e05"`);
        await queryRunner.query(`ALTER TABLE "members" DROP COLUMN "gender"`);
        await queryRunner.query(`DROP TABLE "member_workout_plans"`);
        await queryRunner.query(`DROP TABLE "announcements"`);
        await queryRunner.query(`DROP TYPE "public"."member_workout_plans_period_enum"`);
        await queryRunner.query(`DROP TABLE "workout_categories"`);
        await queryRunner.query(`DROP TABLE "exercises"`);
    }

}
