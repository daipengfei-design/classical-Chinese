import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRoleToUser1767935000000 implements MigrationInterface {
    name = 'AddRoleToUser1767935000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` ADD \`role\` enum('user', 'admin', 'editor', 'operator') NOT NULL DEFAULT 'user' AFTER \`avatar\``);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`users\` DROP COLUMN \`role\``);
    }

}
