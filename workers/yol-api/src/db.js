import pg from "pg";

const { Pool } = pg;
let pool;
let poolConnectionString;

function getConnectionString(env) {
  const value = env?.HYPERDRIVE?.connectionString;
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("HYPERDRIVE binding is not configured");
  }
  return value;
}

/**
 * Return one small pg pool per Worker isolate. Hyperdrive manages the
 * upstream connection pool; this local pool limits concurrent client work.
 * Never log or return the connection string.
 */
export function getDatabase(env) {
  const connectionString = getConnectionString(env);
  if (!pool || poolConnectionString !== connectionString) {
    pool = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000
    });
    poolConnectionString = connectionString;
  }
  return pool;
}

export async function query(env, text, values = []) {
  const db = getDatabase(env);
  return db.query(text, values);
}

export async function withTransaction(env, callback) {
  const db = getDatabase(env);
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try { await client.query("ROLLBACK"); } catch (rollbackError) {
      console.error("YOL database rollback failed:", rollbackError?.message || "unknown error");
    }
    throw error;
  } finally {
    client.release();
  }
}
