import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPinyinColumns1767683929846 implements MigrationInterface {
    name = 'AddPinyinColumns1767683929846'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`pinyin_title\` varchar(1000) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`pinyin_author\` varchar(500) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`initials_title\` varchar(200) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`initials_author\` varchar(100) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`initials_author\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`initials_title\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`pinyin_author\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`pinyin_title\``);
    }

}
