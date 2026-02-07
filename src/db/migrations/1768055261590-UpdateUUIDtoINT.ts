import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateUUIDtoINT1768055261590 implements MigrationInterface {
    name = 'UpdateUUIDtoINT1768055261590'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "memberId"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "trainerId"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "exerciseId"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "member_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "trainer_id" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_434d9aa6a85d7a8021acb9d2a9f"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ALTER COLUMN "exercise_id" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_a4f71f364b83020d89bb046fabd" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_6028bd0986c93f8614dffe0c15a" FOREIGN KEY ("trainer_id") REFERENCES "trainers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_434d9aa6a85d7a8021acb9d2a9f" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_434d9aa6a85d7a8021acb9d2a9f"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_6028bd0986c93f8614dffe0c15a"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP CONSTRAINT "FK_a4f71f364b83020d89bb046fabd"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ALTER COLUMN "exercise_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD CONSTRAINT "FK_434d9aa6a85d7a8021acb9d2a9f" FOREIGN KEY ("exercise_id") REFERENCES "exercises"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "trainer_id"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" DROP COLUMN "member_id"`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "exerciseId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "trainerId" uuid NOT NULL`);
        await queryRunner.query(`ALTER TABLE "member_workout_plans" ADD "memberId" uuid NOT NULL`);
    }

}
