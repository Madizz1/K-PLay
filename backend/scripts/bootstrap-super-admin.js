require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  if (!email || !password) {
    throw new Error('SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD must be configured as server secrets.');
  }
  if (password.length < 14) throw new Error('Super Admin password must be at least 14 characters.');

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: true } : undefined
  });

  try {
    const existing = await pool.query('SELECT id, role FROM users WHERE email = $1', [email]);
    if (existing.rowCount) {
      if (existing.rows[0].role !== 'super_admin') {
        throw new Error('That email already belongs to a non-Super Admin account. No role was changed.');
      }
      console.log('Super Admin already exists. No changes made.');
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await pool.query(
      `INSERT INTO users (email, password_hash, display_name, role)
       VALUES ($1, $2, 'K-Play Super Admin', 'super_admin')`,
      [email, passwordHash]
    );
    console.log('Super Admin account created successfully.');
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Super Admin bootstrap failed:', error.message);
  process.exitCode = 1;
});
