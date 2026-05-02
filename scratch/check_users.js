const { db } = require('./lib/db');

async function checkUsers() {
  const result = await db.query('SELECT username, email, role FROM app_users');
  console.log(JSON.stringify(result.rows, null, 2));
  process.exit(0);
}

checkUsers().catch(err => {
  console.error(err);
  process.exit(1);
});
