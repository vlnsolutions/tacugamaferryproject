import { query } from "../lib/server/inventory-service.js";

async function checkRoles() {
  try {
    const roles = await query("SELECT * FROM roles;");
    console.log("ROLES:", JSON.stringify(roles.rows, null, 2));

    const users = await query("SELECT id, name, email, role FROM app_users;");
    console.log("USERS:", JSON.stringify(users.rows, null, 2));
  } catch (error) {
    console.error("ERROR:", error);
  }
}

checkRoles();
