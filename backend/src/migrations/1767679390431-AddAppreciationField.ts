import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAppreciationField1767679390431 implements MigrationInterface {
    name = 'AddAppreciationField1767679390431'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`appreciation\` text NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`appreciation\``);
    }

}
