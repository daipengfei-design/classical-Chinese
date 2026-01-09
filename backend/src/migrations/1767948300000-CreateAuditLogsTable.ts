import { MigrationInterface, QueryRunner, Table, TableForeignKey } from "typeorm";

export class CreateAuditLogsTable1767948300000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(new Table({
            name: "audit_logs",
            columns: [
                {
                    name: "id",
                    type: "varchar",
                    length: "36",
                    isPrimary: true,
                },
                {
                    name: "action",
                    type: "varchar",
                    length: "50",
                },
                {
                    name: "module",
                    type: "varchar",
                    length: "50",
                },
                {
                    name: "details",
                    type: "text",
                    isNullable: true,
                },
                {
                    name: "ip_address",
                    type: "varchar",
                    length: "45",
                    isNullable: true,
                },
                {
                    name: "user_id",
                    type: "varchar",
                    length: "36",
                },
                {
                    name: "created_at",
                    type: "timestamp",
                    default: "CURRENT_TIMESTAMP",
                }
            ]
        }), true);

        await queryRunner.createForeignKey("audit_logs", new TableForeignKey({
            columnNames: ["user_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "users",
            onDelete: "CASCADE"
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable("audit_logs");
        if (table) {
            const foreignKey = table.foreignKeys.find(fk => fk.columnNames.indexOf("user_id") !== -1);
            if (foreignKey) {
                await queryRunner.dropForeignKey("audit_logs", foreignKey);
            }
        }
        await queryRunner.dropTable("audit_logs");
    }
}
