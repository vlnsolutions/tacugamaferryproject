import { headers } from "next/headers";

/**
 * Extracts the tenant ID from the X-Tenant-Id header.
 * This is used to ensure data isolation across different business units.
 */
export async function getTenantIdFromHeaders(): Promise<string | undefined> {
  const headerList = await headers();
  const tenantId = headerList.get("x-tenant-id");
  
  if (!tenantId) {
    // In some cases (like initial development or legacy requests) 
    // we might want to default to a specific tenant or handle it gracefully.
    return undefined;
  }
  
  return tenantId;
}
