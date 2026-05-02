// Removed server-only

import { Pool, type QueryResult, type QueryResultRow } from "pg";
import { serverEnv } from "@/lib/server-env";

declare global {
  var inventoryDbPool: Pool | undefined;
}

const pool =
  global.inventoryDbPool ??
  new Pool({
    connectionString: serverEnv.DATABASE_URL,
    ssl: serverEnv.DATABASE_URL.includes("sslmode=require")
      ? { rejectUnauthorized: false }
      : undefined,
  });

if (process.env.NODE_ENV !== "production") {
  global.inventoryDbPool = pool;
}

export const db = pool;

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  try {
    const start = Date.now();
    const result = await db.query<T>(text, params);
    const duration = Date.now() - start;
    // Only log short summary to avoid bloat
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DB] Query executed in ${duration}ms | Rows: ${result.rowCount}`);
    }
    return result;
  } catch (error: any) {
    console.error("================ DATABASE QUERY ERROR ================");
    console.error("[DB] Query:", text);
    console.error("[DB] Params:", JSON.stringify(params));
    console.error("[DB] Error:", error.message);
    console.error("======================================================");
    throw error;
  }
}

/**
 * Helper to get the tenant-specific table name.
 * Example: t('sales', 'tacugama') -> 'tacugama_sales'
 */
export function t(baseTable: string, tenantId?: string): string {
  const tid = tenantId || 'ferry';
  // List of tables that should be isolated per tenant
  const isolatedTables = [
    'sales', 'products', 'customers', 'outlets', 'categories', 
    'suppliers', 'purchases', 'stock_movements', 'audit_logs',
    'vessels', 'routes', 'schedules', 'trips', 'bookings', 
    'issued_tickets', 'payments', 'visitor_entries', 'guest_profiles',
    'app_users', 'roles', 'system_settings', 'notifications'
  ];
  
  if (isolatedTables.includes(baseTable)) {
    return `${tid}_${baseTable}`;
  }
  return baseTable; // Global tables like app_users, roles, system_settings
}
