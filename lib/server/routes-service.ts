import { query, ensureDatabaseSetup, t } from "@/lib/server/ticketing-service";
import { randomUUID } from "crypto";

export async function getRoutesData(tenantId: string = 'ferry') {
  await ensureDatabaseSetup();
  const result = await query(
    `SELECT * FROM ${t('routes', tenantId)} ORDER BY origin ASC, destination ASC;`,
    []
  );
  return result.rows;
}

export async function createRouteData(data: any, tenantId: string = 'ferry') {
  const id = `route-${randomUUID().substring(0, 8)}`;
  const result = await query(
    `INSERT INTO ${t('routes', tenantId)} (id, origin, destination, duration_minutes)
     VALUES ($1, $2, $3, $4)
     RETURNING *;`,
    [id, data.origin, data.destination, data.duration_minutes || 0]
  );
  return result.rows[0];
}

export async function updateRouteData(data: any, tenantId: string = 'ferry') {
  const result = await query(
    `UPDATE ${t('routes', tenantId)} 
     SET origin = $2, destination = $3, duration_minutes = $4
     WHERE id = $1
     RETURNING *;`,
    [data.id, data.origin, data.destination, data.duration_minutes || 0]
  );
  return result.rows[0];
}

export async function deleteRouteData(id: string, tenantId: string = 'ferry') {
  await query(`DELETE FROM ${t('routes', tenantId)} WHERE id = $1;`, [id]);
}
