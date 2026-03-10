import { MigrationInterface, QueryRunner } from "typeorm";

export class Trainerprofilephoto1770755053472 implements MigrationInterface {
    name = 'Trainerprofilephoto1770755053472'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "trainers" ADD "profile_photo_url" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "trainers" DROP COLUMN "profile_photo_url"`);
    }

}
