import { Client } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

async function test() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });
  try {
    await client.connect();
    console.log('Connected successfully');
    const res = await client.query('SELECT current_database(), now()');
    console.log('Result:', res.rows[0]);
    await client.end();
  } catch (err) {
    console.error('Connection error:', err.message);
    process.exit(1);
  }
}

test();
