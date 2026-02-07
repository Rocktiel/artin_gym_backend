import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateMemberWorkoutPlan1769278020164 implements MigrationInterface {
    name = 'UpdateMemberWorkoutPlan1769278020164'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_6028bd0986c93f8614dffe0c15a"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "period"`);
        await queryRunner.query(`DROP TYPE "public"."member_workout_plans_period_enum"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "assignedDate"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "trainer_id"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "duration_months" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "start_date" date NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "end_date" date NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "end_date"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "start_date"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "duration_months"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "trainer_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "assignedDate" date`);
        await queryRunner.query(`CREATE TYPE "public"."member_workout_plans_period_enum" AS ENUM('weekly', 'monthly')`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "period" "public"."member_workout_plans_period_enum" NOT NULL DEFAULT 'weekly'`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_6028bd0986c93f8614dffe0c15a" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
