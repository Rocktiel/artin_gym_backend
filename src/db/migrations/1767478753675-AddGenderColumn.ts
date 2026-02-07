import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGenderColumn1767478753675 implements MigrationInterface {
    name = 'AddGenderColumn1767478753675'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "members" ADD "gender" character varying(20)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "members" DROP COLUMN "gender"`);
    }

}
