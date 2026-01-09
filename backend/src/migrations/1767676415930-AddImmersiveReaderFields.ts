import { MigrationInterface, QueryRunner } from "typeorm";

export class AddImmersiveReaderFields1767676415930 implements MigrationInterface {
    name = 'AddImmersiveReaderFields1767676415930'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`idx_author_name\` ON \`authors\``);
        await queryRunner.query(`DROP INDEX \`idx_poem_author\` ON \`poems\``);
        await queryRunner.query(`DROP INDEX \`idx_poem_title\` ON \`poems\``);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`notes\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`translation\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`audio_url\` varchar(500) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` ADD \`tags\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`id\` \`id\` varchar(100) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`name\` \`name\` varchar(100) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`intro\` \`intro\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`dynasty\` \`dynasty\` varchar(20) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`id\` \`id\` varchar(100) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`title\` \`title\` varchar(500) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`author\` \`author\` varchar(200) NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`paragraphs\` \`paragraphs\` json NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`strains\` \`strains\` json NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`rhythmic\` \`rhythmic\` varchar(200) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`dynasty\` \`dynasty\` varchar(20) NULL`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`type\` \`type\` varchar(20) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`type\` \`type\` varchar(20) NULL COMMENT '作品类型(poetry/ci/yuanqu/etc)'`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`dynasty\` \`dynasty\` varchar(20) NULL COMMENT '朝代'`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`rhythmic\` \`rhythmic\` varchar(200) NULL COMMENT '词牌名/曲牌名'`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`strains\` \`strains\` json NULL COMMENT '平仄'`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`paragraphs\` \`paragraphs\` json NULL COMMENT '内容'`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`author\` \`author\` varchar(200) NULL COMMENT '作者姓名'`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`title\` \`title\` varchar(500) NULL COMMENT '标题'`);
        await queryRunner.query(`ALTER TABLE \`poems\` CHANGE \`id\` \`id\` varchar(100) NOT NULL COMMENT '作品唯一标识(UUID)'`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`dynasty\` \`dynasty\` varchar(20) NULL COMMENT '朝代'`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`intro\` \`intro\` text NULL COMMENT '作者简介'`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`name\` \`name\` varchar(100) NOT NULL COMMENT '作者姓名'`);
        await queryRunner.query(`ALTER TABLE \`authors\` CHANGE \`id\` \`id\` varchar(100) NOT NULL COMMENT '作者唯一标识(UUID)'`);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`tags\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`audio_url\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`translation\``);
        await queryRunner.query(`ALTER TABLE \`poems\` DROP COLUMN \`notes\``);
        await queryRunner.query(`CREATE INDEX \`idx_poem_title\` ON \`poems\` (\`title\`)`);
        await queryRunner.query(`CREATE INDEX \`idx_poem_author\` ON \`poems\` (\`author\`)`);
        await queryRunner.query(`CREATE INDEX \`idx_author_name\` ON \`authors\` (\`name\`)`);
    }

}
