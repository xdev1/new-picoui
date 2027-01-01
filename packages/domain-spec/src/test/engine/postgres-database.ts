import { Pool } from 'pg';
import { afterAll } from 'vitest';

import type { DomainData } from '../../main/api/index.js';
import type { StoresByTenant } from '../../main/engine/index.js';
import { postgresStore, upgradePostgres } from '../../main/postgres/index.js';

export { databaseUrl, newSchema, owner, pool, storesOf };

/** The database of the tests, one of its superuser's; without it they are skipped. */
const databaseUrl = process.env['DOMAIN_SPEC_POSTGRES'];

/** Who owns the tests' tables and reads them: no superuser, so the policies hold for it. */
const OWNER = 'domain_spec_test';

const connections = { connectionString: databaseUrl };
const owner = new Pool({ ...connections, options: `-c role=${OWNER}` });
/** Whom no policy holds back. */
const pool = new Pool(connections);
const schemas: string[] = [];

/** An empty schema, gone after the file's tests. */
async function newSchema(): Promise<string> {
  const schema = `test_${crypto.randomUUID().replaceAll('-', '')}`;

  await pool.query(`do $$ begin create role ${OWNER}; exception when duplicate_object or unique_violation then end $$`);
  await pool.query(`create schema ${schema} authorization ${OWNER}`);
  schemas.push(schema);

  return schema;
}

/** The stores of a domain in a schema of its own. */
async function storesOf(domain: DomainData): Promise<StoresByTenant> {
  const schema = await newSchema();

  await upgradePostgres(owner, domain, { schema });

  return (tenant) => postgresStore(owner, domain.model, { tenant, schema });
}

afterAll(async () => {
  for (const schema of schemas) {
    await pool.query(`drop schema ${schema} cascade`);
  }

  await Promise.all([owner.end(), pool.end()]);
});
