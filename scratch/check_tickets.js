
const { Client } = require('pg');
const client = new Client({ connectionString: 'postgres://postgres:postgres@localhost:5432/postgres' });
client.connect().then(async () => {
  try {
    const res = await client.query('SELECT ticket_number, tenant_id FROM issued_tickets ORDER BY id DESC LIMIT 5');
    console.log('Recent Tickets:', JSON.stringify(res.rows, null, 2));
    
    const count = await client.query('SELECT COUNT(*) FROM issued_tickets');
    console.log('Total Tickets:', count.rows[0].count);
    
  } catch (e) {
    console.error(e);
  } finally {
    client.end();
  }
});
