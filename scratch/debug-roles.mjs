import pkg from 'pg';
const { Pool } = pkg;
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');
const envContent = fs.readFileSync(envPath, 'utf8');

const getEnvVar = (name) => {
  const match = envContent.match(new RegExp(`${name}=["']?([^"'\n]+)["']?`));
  return match ? match[1] : null;
};

const pool = new Pool({ connectionString: getEnvVar('DATABASE_URL') });

async function debug() {
  try {
    const roles = await pool.query('SELECT * FROM roles');
    console.log('Roles:');
    console.log(JSON.stringify(roles.rows, null, 2));

    const users = await pool.query('SELECT * FROM app_users');
    console.log('Users:');
    console.log(JSON.stringify(users.rows, null, 2));
  } catch (err) {
    console.error(err.message);
  } finally {
    await pool.end();
  }
}
debug();
