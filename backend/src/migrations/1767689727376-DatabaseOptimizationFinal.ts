import { MigrationInterface, QueryRunner } from "typeorm";

export class DatabaseOptimizationFinal1767689727376 implements MigrationInterface {
    name = 'DatabaseOptimizationFinal1767689727376'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 0. 修改拼音列长度以支持索引
        await queryRunner.query(`ALTER TABLE \`poems\` MODIFY \`pinyin_title\` varchar(500) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` MODIFY \`pinyin_author\` varchar(200) NULL`);

        await queryRunner.query(`CREATE INDEX \`IDX_d65a7d4db0328cb8dbee5dcaee\` ON \`poems\` (\`initials_author\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_4f918d29248e15f9e1929e058c\` ON \`poems\` (\`pinyin_author\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_57379c64596ae3696a055673cf\` ON \`poems\` (\`initials_title\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_15d13bc21c076145b8bb96e779\` ON \`poems\` (\`pinyin_title\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_0e6d19ce37bd13550c59910e8c\` ON \`poems\` (\`type\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_89c6fff0b96727d62604593949\` ON \`poems\` (\`dynasty\`)`);
        await queryRunner.query(`CREATE INDEX \`IDX_c776e01e4b96f4a653ac091812\` ON \`poems\` (\`author\`)`);

        // 1. 标题和作者全文索引
        await queryRunner.query(`ALTER TABLE \`poems\` ADD FULLTEXT INDEX \`FTX_title_author\` (\`title\`, \`author\`) WITH PARSER ngram`);
        
        // 2. 正文全文索引 (使用 STORED 生成列)
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`content_search\` TEXT AS (CAST(\`paragraphs\` AS CHAR)) STORED`);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD FULLTEXT INDEX \`FTX_content\` (\`content_search\`) WITH PARSER ngram`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` DROP INDEX \`FTX_content\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`content_search\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP INDEX \`FTX_title_author\``);

        await queryRunner.query(`DROP INDEX \`IDX_c776e01e4b96f4a653ac091812\` ON \`poems\``);
        await queryRunner.query(`DROP INDEX \`IDX_89c6fff0b96727d62604593949\` ON \`poems\``);
        await queryRunner.query(`DROP INDEX \`IDX_0e6d19ce37bd13550c59910e8c\` ON \`poems\``);
        await queryRunner.query(`DROP INDEX \`IDX_15d13bc21c076145b8bb96e779\` ON \`poems\``);
        await queryRunner.query(`DROP INDEX \`IDX_57379c64596ae3696a055673cf\` ON \`poems\``);
        await queryRunner.query(`DROP INDEX \`IDX_4f918d29248e15f9e1929e058c\` ON \`poems\``);
        await queryRunner.query(`DROP INDEX \`IDX_d65a7d4db0328cb8dbee5dcaee\` ON \`poems\``);

        await queryRunner.query(`ALTER TABLE \`poems\` MODIFY \`pinyin_author\` varchar(500) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` MODIFY \`pinyin_title\` varchar(1000) NULL`);
    }

}
