import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsFirstLogin1764368605201 implements MigrationInterface {
    name = 'AddIsFirstLogin1764368605201'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "is_first_login" boolean NOT NULL DEFAULT true`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "is_first_login"`);
    }

}
