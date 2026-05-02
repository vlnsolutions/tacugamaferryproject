const appName = process.env.NEXT_PUBLIC_APP_NAME || "Ticketing Management System";
const appTier = process.env.NEXT_PUBLIC_APP_TIER || "Enterprise";
const appDescription =
  process.env.NEXT_PUBLIC_APP_DESCRIPTION ||
  "Specialized multi-tenant ticketing and operational management platform.";
const companyName =
  process.env.NEXT_PUBLIC_COMPANY_NAME || "Ticketing Management System";
const loginEmail =
  process.env.NEXT_PUBLIC_LOGIN_EMAIL || "admin@vlnsolutions.com";
const loginPassword = process.env.NEXT_PUBLIC_LOGIN_PASSWORD || "admin123";
const authStorageKey =
  process.env.NEXT_PUBLIC_AUTH_STORAGE_KEY || "inventorypro_auth";
const mockUserName =
  process.env.NEXT_PUBLIC_USER_NAME || "Musa Noah Mentor";
const mockUserEmail =
  process.env.NEXT_PUBLIC_USER_EMAIL || "musa@inventorypro.com";
const mockUserRole = process.env.NEXT_PUBLIC_USER_ROLE || "Sales";

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export const appConfig = {
  appName,
  appTier,
  appDescription,
  companyName,
  loginEmail,
  loginPassword,
  authStorageKey,
  mockUserName,
  mockUserEmail,
  mockUserRole,
  mockUserInitials: getInitials(mockUserName),
  nraInfo: "NATIONAL REVENUE AUTHORITY",
  nraTin: "1000044890",
  nraAddress: "4 KISSY ROAD, FREETOWN, WESTERN URBAN",
  nraPhone: "075032805",
  nraIsn: "SL01000115",
  nraMrc: "SL01000115-1",
};

