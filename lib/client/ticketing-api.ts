import type { AppUser, AuditLog, Customer, DashboardSummary, Outlet, PaymentType, Product, SaleRecord, StockMovement, Supplier, WeeklyStockMovement, PurchaseRecord, SessionUser } from "@/lib/types";
export type { AppUser };

export type CategoryRecord = {
  id: string;
  parentId: string | null;
  name: string;
  code: string;
  description: string;
  isActive: boolean;
  color: string;
  productCount: number;
  totalStockVolume: number;
  tenantId: string;
};

export type CustomerRecord = Customer;
export type OutletRecord = Outlet;
export type UserRecord = AppUser;

export type RoleRecord = {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
};

export type ReportRow = {
  id: string;
  name: string;
  sku: string;
  category: string;
  quantity: number;
  value: number;
};

export type StockReportRow = {
  name: string;
  model: string;
  salesPrice: number;
  purchasePrice: number;
  inQty: number;
  outQty: number;
  stock: number;
  stockSalePrice: number;
  stockPurchasePrice: number;
};

export type ReportsPayload = {
  categoryMetrics: Array<{ name: string; value: number; count: number }>;
  topProducts: ReportRow[];
  salesByOutlet: Array<{ name: string; amount: number; count: number }>;
  salesByStaff: Array<{ name: string; amount: number; count: number }>;
  productPerformance: Array<{ name: string; quantity: number; amount: number; profit: number }>;
  stockReport: StockReportRow[];
  ticketing: {
    tripRevenue: any[];
    vesselRevenue: any[];
    occupancy: any[];
  };
  reconciliation: Array<{ method: string; count: number; amount: number }>;
};

/**
 * Reads the active tenant ID from localStorage.
 * Falls back to 'ferry' if nothing is stored.
 */
function getTenantId(): string {
  if (typeof window === 'undefined') return 'ferry';
  try {
    const stored = localStorage.getItem('activeTenant');
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed?.id || 'ferry';
    }
  } catch { /* silent */ }
  return 'ferry';
}

async function requestJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const tenantId = getTenantId();
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "X-Tenant-Id": tenantId,
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  const payload = await response.json();
  if (!response.ok || payload?.ok === false) {
    throw new Error(payload?.error || "Request failed");
  }

  return payload as T;
}

export async function fetchProducts(tenantId?: string) {
  const payload = await requestJson<{ ok: true; products: Product[] }>("/api/products", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.products;
}

export async function createProduct(product: Pick<Product, "sku" | "name" | "category" | "categoryId" | "unit" | "qtyOnHand" | "reorderPoint" | "unitCost" | "sellingPrice" | "currency" | "outletId" | "supplierId" | "supplierPrice" | "tenantId">) {
  const payload = await requestJson<{ ok: true; product: Product }>("/api/products", {
    method: "POST",
    body: JSON.stringify(product),
  });
  return payload.product;
}

export async function updateProduct(product: Pick<Product, "id" | "sku" | "name" | "category" | "categoryId" | "unit" | "qtyOnHand" | "reorderPoint" | "unitCost" | "sellingPrice" | "currency" | "outletId" | "supplierId" | "supplierPrice">) {
  const payload = await requestJson<{ ok: true; product: Product }>("/api/products", {
    method: "PUT",
    body: JSON.stringify(product),
  });
  return payload.product;
}

export async function deleteProduct(id: string) {
  await requestJson<{ ok: true }>("/api/products", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchCategories(tenantId?: string) {
  const payload = await requestJson<{ ok: true; categories: CategoryRecord[] }>("/api/categories", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.categories;
}

export async function createCategory(category: Partial<CategoryRecord>) {
  const payload = await requestJson<{ ok: true; category: CategoryRecord }>("/api/categories", {
    method: "POST",
    body: JSON.stringify(category),
  });
  return payload.category;
}

export async function updateCategory(category: Partial<CategoryRecord>) {
  const payload = await requestJson<{ ok: true; category: CategoryRecord }>("/api/categories", {
    method: "PUT",
    body: JSON.stringify(category),
  });
  return payload.category;
}

export async function deleteCategory(id: string) {
  await requestJson<{ ok: true }>("/api/categories", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchCustomers(tenantId?: string) {
  const payload = await requestJson<{ ok: true; customers: CustomerRecord[] }>("/api/customers", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.customers;
}

export async function createCustomer(customer: Pick<CustomerRecord, "name" | "phone" | "email" | "address" | "tenantId">) {
  const payload = await requestJson<{ ok: true; customer: CustomerRecord }>("/api/customers", {
    method: "POST",
    body: JSON.stringify(customer),
  });
  return payload.customer;
}

export async function updateCustomer(customer: Pick<CustomerRecord, "id" | "name" | "phone" | "email" | "address">) {
  const payload = await requestJson<{ ok: true; customer: CustomerRecord }>("/api/customers", {
    method: "PUT",
    body: JSON.stringify(customer),
  });
  return payload.customer;
}

export async function deleteCustomer(id: string) {
  await requestJson<{ ok: true }>("/api/customers", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchOutlets(tenantId?: string) {
  const payload = await requestJson<{ ok: true; outlets: OutletRecord[] }>("/api/outlets", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.outlets;
}

export async function fetchSuppliers(tenantId?: string) {
  const payload = await requestJson<{ ok: true; suppliers: any[] }>("/api/suppliers", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.suppliers;
}

export async function createOutlet(outlet: Pick<OutletRecord, "name" | "code" | "address" | "isActive" | "tenantId">) {
  const payload = await requestJson<{ ok: true; outlet: OutletRecord }>("/api/outlets", {
    method: "POST",
    body: JSON.stringify(outlet),
  });
  return payload.outlet;
}

export async function updateOutlet(outlet: Pick<OutletRecord, "id" | "name" | "code" | "address" | "isActive">) {
  const payload = await requestJson<{ ok: true; outlet: OutletRecord }>("/api/outlets", {
    method: "PUT",
    body: JSON.stringify(outlet),
  });
  return payload.outlet;
}

export async function deleteOutlet(id: string) {
  await requestJson<{ ok: true }>("/api/outlets", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchUsers() {
  const payload = await requestJson<{ ok: true; users: UserRecord[] }>("/api/users");
  return payload.users;
}

export async function createUser(user: Pick<UserRecord, "username" | "email" | "name" | "role" | "outletId" | "isActive" | "canApprove" | "tenantId"> & { password?: string }) {
  const payload = await requestJson<{ ok: true; user: UserRecord }>("/api/users", {
    method: "POST",
    body: JSON.stringify(user),
  });
  return payload.user;
}

export async function updateUser(user: Pick<UserRecord, "id" | "username" | "email" | "name" | "role" | "outletId" | "isActive" | "canApprove"> & { password?: string }) {
  const payload = await requestJson<{ ok: true; user: UserRecord }>("/api/users", {
    method: "PUT",
    body: JSON.stringify(user),
  });
  return payload.user;
}

export async function deleteUser(id: string) {
  await requestJson<{ ok: true }>("/api/users", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchRoles() {
  const payload = await requestJson<{ ok: true; roles: RoleRecord[] }>("/api/roles");
  return payload.roles;
}

export async function createRole(role: Pick<RoleRecord, "name" | "description" | "permissions">) {
  const payload = await requestJson<{ ok: true; role: RoleRecord }>("/api/roles", {
    method: "POST",
    body: JSON.stringify(role),
  });
  return payload.role;
}

export async function updateRole(role: Pick<RoleRecord, "id" | "name" | "description" | "permissions">) {
  const payload = await requestJson<{ ok: true; role: RoleRecord }>("/api/roles", {
    method: "PUT",
    body: JSON.stringify(role),
  });
  return payload.role;
}

export async function deleteRole(id: string) {
  await requestJson<{ ok: true }>("/api/roles", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchSales(tenantId?: string, customPath?: string): Promise<SaleRecord[]> {
  const url = customPath || "/api/sales";
  const payload = await requestJson<{ ok: true; sales: SaleRecord[] }>(url, {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.sales;
}

export async function createSale(sale: {
  saleNumber?: string;
  productId?: string;
  customer: string;
  quantity?: number;
  unitPrice?: number;
  soldBy?: string;
  paymentType?: PaymentType;
  outletId?: string;
  memoNumber?: string;
  status?: SaleRecord["status"];
  soldAt?: string;
  notes?: string;
  tripId?: string;
  customerPhone?: string;
  customerEmail?: string;
  tenantId?: string;
  routeId?: string;
  items?: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
    tripId?: string;
    routeId?: string;
    customer?: string;
  }>;
}, apiPath?: string) {
  const url = apiPath || "/api/sales";
  const payload = await requestJson<{ ok: true; sale: SaleRecord }>(url, {
    method: "POST",
    body: JSON.stringify(sale),
  });
  return payload.sale;
}

export async function updateSale(sale: Pick<SaleRecord, "id" | "saleNumber" | "productName" | "customer" | "quantity" | "unitPrice" | "paymentType" | "outletId" | "outletName" | "memoNumber" | "status" | "approvalStatus" | "items" | "total" | "profit" | "soldBy" | "dateLabel">, apiPath?: string) {
  const url = apiPath || "/api/sales";
  const payload = await requestJson<{ ok: true; sale: SaleRecord }>(url, {
    method: "PUT",
    body: JSON.stringify(sale),
  });
  return payload.sale;
}

export async function deleteSale(id: string, apiPath?: string) {
  const url = apiPath || "/api/sales";
  await requestJson<{ ok: true }>(url, {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchReports(tenantId?: string) {
  const payload = await requestJson<{ ok: true; reports: ReportsPayload }>("/api/reports", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.reports;
}

export async function fetchDashboardSummary(tenantId?: string) {
  const payload = await requestJson<{ ok: true; summary: DashboardSummary }>("/api/dashboard/summary", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.summary;
}

export async function suggestSku(name: string) {
  const payload = await requestJson<{ ok: true; sku: string }>(`/api/products/suggest-sku?name=${encodeURIComponent(name)}`);
  return payload.sku;
}

export async function suggestSaleNumber(tenantId: string = 'ferry') {
  const payload = await requestJson<{ ok: true; saleNumber: string }>(`/api/sales/suggest-sale-number?tenantId=${tenantId}`);
  return payload.saleNumber;
}

export async function suggestMemoNumber() {
  const payload = await requestJson<{ ok: true; memoNumber: string }>("/api/sales/suggest-memo-number");
  return payload.memoNumber;
}

export async function fetchVessels(tenantId?: string) {
  const payload = await requestJson<{ ok: true; vessels: any[] }>("/api/vessels", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.vessels;
}

export async function fetchTrips(tenantId?: string, routeId?: string) {
  let url = "/api/trips";
  if (routeId) {
    url += `?routeId=${routeId}`;
  }
  const payload = await requestJson<{ ok: true; trips: any[] }>(url, {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.trips;
}

export async function fetchRoutes(tenantId?: string) {
  const payload = await requestJson<{ ok: true; routes: any[] }>("/api/routes", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.routes;
}

export async function fetchBookings(tenantId?: string) {
  const payload = await requestJson<{ ok: true; bookings: any[] }>("/api/bookings", {
    headers: tenantId ? { "X-Tenant-Id": tenantId } : {},
  });
  return payload.bookings;
}

export async function createBooking(booking: {
  tripId: string;
  customerId?: string;
  customerName: string;
  totalAmount: number;
  paymentType: string;
  tickets: Array<{ typeId: string; passengerName: string; vehicleReg?: string }>;
}) {
  const payload = await requestJson<{ ok: true; booking: any }>("/api/bookings", {
    method: "POST",
    body: JSON.stringify(booking),
  });
  return payload.booking;
}

export async function validateTicket(ticketNumber: string) {
  const payload = await requestJson<{ ok: true; ticket: any }>("/api/tickets/validate", {
    method: "POST",
    body: JSON.stringify({ ticketNumber }),
  });
  return payload.ticket;
}

export async function createTrip(trip: { routeName: string; departureTime: string; vesselId?: string; capacity: number; tenantId: string }) {
  const payload = await requestJson<{ ok: true; trip: any }>("/api/trips", {
    method: "POST",
    body: JSON.stringify(trip),
  });
  return payload.trip;
}

export async function deleteTrip(id: string) {
  await requestJson<{ ok: true }>("/api/trips", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function updateTrip(trip: any) {
  const payload = await requestJson<{ ok: true; trip: any }>("/api/trips", {
    method: "PUT",
    body: JSON.stringify(trip),
  });
  return payload.trip;
}

export async function createVessel(vessel: { name: string; capacity: number; vehicleCapacity?: number; tenantId: string }) {
  const payload = await requestJson<{ ok: true; vessel: any }>("/api/vessels", {
    method: "POST",
    body: JSON.stringify(vessel),
  });
  return payload.vessel;
}

export async function deleteVessel(id: string) {
  await requestJson<{ ok: true }>("/api/vessels", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

export async function fetchAuditLogs() {
  const payload = await requestJson<{ ok: true; auditLogs: AuditLog[] }>("/api/audit-logs");
  return payload.auditLogs;
}

export async function fetchStockMovements() {
  const payload = await requestJson<{ ok: true; stockMovements: StockMovement[] }>("/api/reports/stock-movements");
  return payload.stockMovements;
}

export async function fetchAuditLog(id: string) {
  const payload = await requestJson<{ ok: true; auditLog: AuditLog }>(`/api/audit-logs/${id}`);
  return payload.auditLog;
}

export async function fetchSoftwareSettings() {
  const payload = await requestJson<{ ok: true; settings: any }>("/api/settings/software");
  return payload.settings;
}

export async function saveSoftwareSettings(settings: any) {
  const payload = await requestJson<{ ok: true; settings: any }>("/api/settings/software", {
    method: "POST",
    body: JSON.stringify(settings),
  });
  return payload.settings;
}
export async function fetchProfile() {
  const payload = await requestJson<{ ok: true; user: SessionUser }>("/api/profile");
  return payload.user;
}

export async function createProfile(data: any) {
  const payload = await requestJson<{ ok: true; user: SessionUser }>("/api/profile", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return payload.user;
}

export async function updateProfile(data: any) {
  const payload = await requestJson<{ ok: true; user: SessionUser }>("/api/profile", {
    method: "PUT",
    body: JSON.stringify(data),
  });
  return payload.user;
}

export async function deleteProfile() {
  await requestJson<{ ok: true }>("/api/profile", {
    method: "DELETE",
  });
}

export async function fetchUserProfile(id: string) {
  const payload = await requestJson<{ ok: true; user: UserRecord }>(`/api/profile/${id}`);
  return payload.user;
}

export async function issueTickets(data: {
  routeId?: string;
  tripId?: string;
  customerName?: string;
  passengers: Array<{ typeId: string; name: string; vehicleReg?: string }>;
  paymentType?: string;
}) {
  const payload = await requestJson<{ ok: true; booking: any }>("/api/tickets/issue", {
    method: "POST",
    body: JSON.stringify(data),
  });
  return payload.booking;
}

export async function calculateTicketPrice(items: Array<{ typeId: string; quantity: number }>) {
  const payload = await requestJson<{ ok: true; totalAmount: number; breakdown: any[] }>("/api/tickets/price", {
    method: "POST",
    body: JSON.stringify({ items }),
  });
  return payload;
}

export async function fetchAgentSales() {
  const payload = await requestJson<{ ok: true; sales: SaleRecord[] }>("/api/profile/sales");
  return payload.sales;
}
