import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAIStorageFields1767700000000 implements MigrationInterface {
    name = 'AddAIStorageFields1767700000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 检查列是否存在，避免重复添加
        const table = await queryRunner.getTable("poems");
        
        if (table) {
            if (!table.findColumnByName("translation")) {
                await queryRunner.query(`ALTER TABLE \`poems\` ADD \`translation\` json NULL`);
            }
            if (!table.findColumnByName("notes")) {
                await queryRunner.query(`ALTER TABLE \`poems\` ADD \`notes\` json NULL`);
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`translation\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`notes\``);
    }
}
