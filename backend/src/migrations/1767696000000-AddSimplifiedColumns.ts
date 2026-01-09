import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSimplifiedColumns1767696000000 implements MigrationInterface {
    name = 'AddSimplifiedColumns1767696000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 优化策略：由于表中有 FULLTEXT 索引，MySQL 8.0 限制了 INSTANT/INPLACE 算法
        // 最有效的方法是将所有变更合并为一个 ALTER TABLE 语句，确保只重建一次表
        await queryRunner.query(`
            ALTER TABLE \`poems\` 
            ADD \`title_s\` varchar(500) NULL,
            ADD \`author_s\` varchar(200) NULL,
            ADD \`paragraphs_s\` json NULL,
            ADD \`content_search_s\` TEXT AS (CAST(\`paragraphs_s\` AS CHAR)) STORED,
            ADD INDEX \`IDX_author_s\` (\`author_s\`),
            ADD FULLTEXT INDEX \`FTX_content_s\` (\`content_search_s\`) WITH PARSER ngram,
            ADD FULLTEXT INDEX \`FTX_title_author_s\` (\`title_s\`, \`author_s\`) WITH PARSER ngram
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` DROP INDEX \`FTX_title_author_s\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP INDEX \`FTX_content_s\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`content_search_s\``);
        await queryRunner.query(`DROP INDEX \`IDX_author_s\` ON \`poems\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`paragraphs_s\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`author_s\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`title_s\``);
    }

}
