import { TABLE_NAMES } from '../clickhouse/client';
import {
  addColumns,
  runClickhouseMigrationCommands,
} from '../clickhouse/migration';
import { type CodeMigrationEnv, getIsCluster, writeSqlDump } from './helpers';

/**
 * The staging table of imports was made before events had an amount and
 * groups, so an import left both out without a word.
 */
export async function up(env: CodeMigrationEnv) {
  const isClustered = getIsCluster(env);

  const sqls: string[] = addColumns(
    TABLE_NAMES.events_imports,
    ['`revenue` UInt64 DEFAULT 0', '`groups` Array(String) DEFAULT []'],
    isClustered
  );

  writeSqlDump(import.meta.url, sqls);

  if (!process.argv.includes('--dry')) {
    await runClickhouseMigrationCommands(sqls);
  }
}
