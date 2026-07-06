require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000,
});

async function main() {
  await pool.query(`SET lock_timeout = '10s'`);
  await pool.query(`SET statement_timeout = '20s'`);
  if (!process.argv.includes('--verify')) {
    await pool.query(`
      ALTER TABLE "comments"
        ADD COLUMN IF NOT EXISTS "color" TEXT NOT NULL DEFAULT '#ffffff';
      ALTER TABLE "uploads"
        ADD COLUMN IF NOT EXISTS "data" BYTEA;
    `);
  }
  const result = await pool.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN ('comments', 'uploads')
      AND column_name IN ('color', 'data')
    ORDER BY table_name, column_name
  `);
  console.log(`Database columns ready: ${result.rows.map((row) => row.column_name).join(', ')}`);
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
