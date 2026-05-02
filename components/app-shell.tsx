"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useMemo } from "react";
import {
  Bell,
  Boxes,
  ChevronDown,
  ChevronRight,
  Grid2x2,
  LockKeyhole,
  LogOut,
  Menu,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  SquareChartGantt,
  Store,
  TrendingUp,
  Truck,
  User,
  Users,
  WalletCards,
  CheckCheck,
  CheckCircle2,
  History,
  ArrowDownLeft,
  ArrowUpRight,
  PlusCircle,
  ClipboardList,
  Scale,
  HandCoins,
  CreditCard,
  CircleAlert,
  Info,
  Ship,
  MapPin,
  Calendar,
  Ticket,
  LayoutDashboard
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/components/auth-provider";
import { useTenant } from "@/hooks/use-tenant";
import { PageFooter } from "@/components/page-footer";
import { appConfig } from "@/lib/env";
import { Tenant } from "@/lib/types";

const navItems = [
  { href: "/{tenant}/dashboard", label: "Dashboard", icon: LayoutDashboard, module: "Dashboard" },
  
  // Common but specialized
  { href: "/ferry/sales", label: "Sales Terminal", icon: TrendingUp, module: "Ferry Sales", tenant: "ferry" },
  { href: "/tacugama/sales", label: "Sales Terminal", icon: Ticket, module: "Tacugama Sales", tenant: "tacugama" },
  { href: "/tacugama/visitors", label: "Visitor Registry", icon: Users, module: "Tacugama Visitor", tenant: "tacugama" },
  { href: "/tacugama/checkin", label: "Check-in Terminal", icon: MapPin, module: "Tacugama Check-in", tenant: "tacugama" },
  
  // Ferry Specific
  { href: "/ferry/scan", label: "Boarding Control", icon: ShieldCheck, module: "Ferry Sales", tenant: "ferry" },
  
  // Tacugama Specific
  // Removed Expedition Registry, Catalog Registry, and Visitor Entry

  { href: "/{tenant}/report", label: "System Reports", icon: SquareChartGantt, module: "Reports" },
];



const settingsNavItems = [
  { href: "/settings/software", label: "Software Settings", icon: SlidersHorizontal, module: "Settings" },
  { href: "/settings/master-data", label: "Master Data", icon: Boxes, module: "Settings" },
  { href: "/settings/access-control", label: "Access Control", icon: LockKeyhole, module: "Settings" },
  { href: "/settings/role-permission", label: "Role Permission", icon: ShieldCheck, module: "Settings" },
  { href: "/settings/audit-log", label: "Audit Log", icon: History, module: "Settings" },
];

function SidebarLogo() {
  const { activeTenant, setActiveTenant } = useTenant();

  const tenants: Tenant[] = [
    {
      id: "tacugama",
      name: "Tacugama",
      slug: "tacugama",
      logoUrl: "/UNDP_logo.jpg", // Placeholder for Tacugama logo
      primaryColor: "#1a472a",
      pricingConfig: { defaultCurrency: "SLL", taxRate: 0.15, discountsEnabled: true },
      ticketRules: { allowRefunds: true, validityDays: 30, transferable: false },
      isActive: true,
      createdAt: "",
      updatedAt: ""
    },
    {
      id: "ferry",
      name: "Great Scarcies Ferry",
      slug: "ferry",
      logoUrl: "/UNDP_logo.jpg", // Placeholder for Ferry logo
      primaryColor: "#004a99",
      pricingConfig: { defaultCurrency: "SLL", taxRate: 0.05, discountsEnabled: false },
      ticketRules: { allowRefunds: false, validityDays: 1, transferable: true },
      isActive: true,
      createdAt: "",
      updatedAt: ""
    }
  ];

  const currentTenant = activeTenant || tenants[0];

  const handleTenantSwitch = (t: Tenant) => {
    setActiveTenant(t);
    window.location.href = `/${t.slug}/dashboard`;
  };

  return (
    <div className="flex items-center gap-4 px-6 h-full w-full">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-3 hover:opacity-80 transition-opacity text-left">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white shadow-md ring-1 ring-slate-100">
              <img src={currentTenant.logoUrl || "/UNDP_logo.jpg"} alt="Logo" className="h-10 w-10 object-contain" />
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <span className="text-[1.1rem] font-[900] tracking-tighter text-[#0f172a] leading-none uppercase truncate">
                {currentTenant.name.split(' ')[0]}
              </span>
              <span className="text-[0.65rem] font-[800] tracking-tight text-slate-500 leading-tight uppercase mt-1 flex items-center gap-1">
                Platform <ChevronDown className="h-2 w-2" />
              </span>
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64 rounded-2xl p-2">
          <DropdownMenuLabel className="text-[0.65rem] font-black uppercase tracking-widest text-slate-400 px-3 py-2">Select Business Unit</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {tenants.map(t => (
            <DropdownMenuItem 
              key={t.id} 
              onClick={() => handleTenantSwitch(t)}
              className={cn(
                "flex items-center gap-3 rounded-xl p-3 cursor-pointer",
                currentTenant.id === t.id ? "bg-slate-100" : "hover:bg-slate-50"
              )}
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-200">
                <img src={t.logoUrl || "/UNDP_logo.jpg"} alt={t.name} className="h-6 w-6 object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-900">{t.name}</span>
                <span className="text-[0.7rem] text-slate-500 capitalize">{t.slug} Platform</span>
              </div>
              {currentTenant.id === t.id && <CheckCircle2 className="h-4 w-4 text-blue-500 ml-auto" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function NavContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { logout, user } = useAuth();
  const { activeTenant } = useTenant();

  const currentSlug = activeTenant?.slug || "tacugama";

  const hasPermission = (module: string) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    if (!user.permissions || !Array.isArray(user.permissions)) return false;
    
    // Convert generic module names to tenant-specific ones for checking
    let moduleToCheck = module;
    const platform = currentSlug.charAt(0).toUpperCase() + currentSlug.slice(1);
    
    if (module === "Dashboard") moduleToCheck = `${platform} Dashboard`;
    if (module === "Reports") moduleToCheck = `${platform} Reports`;
    if (module === "Sales") moduleToCheck = `${platform} Sales`;

    return user.permissions.some(p => p.startsWith(moduleToCheck + ":") || p === moduleToCheck || p === "*");
  };

  const primaryItems = navItems.filter(item => {
    if (item.tenant && item.tenant !== currentSlug) return false;
    return hasPermission(item.module) && item.label !== "System Reports";
  });

  const insightItems = navItems.filter(item => {
    if (item.tenant && item.tenant !== currentSlug) return false;
    const isModuleAllowed = hasPermission(item.module);
    return item.label === "System Reports" && isModuleAllowed;
  });

  const allowedSettingsItems = settingsNavItems.filter((item) => hasPermission(item.module));
  const isSettingsRoute = pathname.startsWith("/settings");
  const [isSettingsOpen, setIsSettingsOpen] = useState(isSettingsRoute);

  useEffect(() => { if (isSettingsRoute) setIsSettingsOpen(true); }, [isSettingsRoute]);

  const NavLink = ({ item }: { item: typeof navItems[0] }) => {
    const resolvedHref = item.href.replace("{tenant}", currentSlug);
    const isActive = pathname === resolvedHref || (resolvedHref !== "/" && pathname.startsWith(resolvedHref));
    return (
      <li>
        <Link
          href={resolvedHref}
          onClick={onNavigate}
          className={cn(
            "group flex items-center gap-3 rounded-[12px] px-3 py-2.5 transition-all duration-200",
            isActive
              ? "bg-primary text-white shadow-md shadow-primary/20"
              : "text-slate-400 hover:bg-white/[0.03] hover:text-white"
          )}
        >
          <item.icon className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-slate-500 group-hover:text-white")} />
          <span className={cn("text-[0.9rem] tracking-tight", isActive ? "font-bold" : "font-medium")}>{item.label}</span>
        </Link>
      </li>
    );
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#090e1a] text-white">
      <nav className="flex-1 overflow-y-auto px-4 py-6 sidebar-scrollbar">
        <div className="space-y-8">
          <div>
            <div className="mb-4 px-3 flex items-center justify-between">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500/60 shrink-0">
                {currentSlug === 'tacugama' ? 'Sanctuary Operations' : 'Ferry Operations'}
              </span>
              <div className="h-px flex-1 bg-white/[0.03] ml-3" />
            </div>
            <ul className="space-y-1">
              {primaryItems.map(item => <NavLink key={item.label + item.tenant} item={item} />)}
            </ul>
          </div>

          <div>
            <div className="mb-4 px-3 flex items-center justify-between">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500/60 shrink-0">Insights & Reports</span>
              <div className="h-px flex-1 bg-white/[0.03] ml-3" />
            </div>
            <ul className="space-y-1">
              {insightItems.map(item => <NavLink key={item.label} item={item} />)}

            </ul>
          </div>

          {allowedSettingsItems.length > 0 && (
            <div>
              <div className="mb-4 px-3 flex items-center justify-between">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-500/60 shrink-0">System</span>
                <div className="h-px flex-1 bg-white/[0.03] ml-3" />
              </div>
              <button
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className={cn("group flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 transition-all", isSettingsOpen ? "bg-white/[0.03] text-white" : "text-slate-400 hover:bg-white/[0.02] hover:text-white")}
              >
                <Settings2 className={cn("h-4 w-4 shrink-0", isSettingsOpen ? "text-primary" : "text-slate-500 group-hover:text-white")} />
                <span className={cn("flex-1 text-[0.9rem] tracking-tight text-left", isSettingsOpen ? "font-bold" : "font-medium")}>Infrastructure</span>
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform opacity-30", isSettingsOpen && "rotate-180")} />
              </button>
              {isSettingsOpen && (
                <div className="mt-1 ml-4 pl-4 border-l border-white/5 space-y-2">
                  {allowedSettingsItems.map(item => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onNavigate}
                      className={cn(
                        "block py-1 text-[0.85rem] transition-all",
                        pathname === item.href ? "text-primary font-bold" : "text-slate-500 hover:text-white font-medium"
                      )}
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </nav>

      <div className="p-4 mt-auto border-t border-white/[0.03] pt-6">
        <button
          onClick={logout}
          className="group flex w-full items-center gap-3 rounded-[12px] bg-white/[0.01] p-3 text-left hover:bg-rose-500/10 hover:border-rose-500/20 transition-all border border-white/[0.03]"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.02] text-slate-500 group-hover:bg-rose-500/20 group-hover:text-rose-500 transition-colors">
            <LogOut className="h-3.5 w-3.5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[0.8rem] font-bold text-white group-hover:text-rose-500 leading-none transition-colors">Sign Out</p>
            <p className="mt-1 text-[0.65rem] font-medium text-slate-500 group-hover:text-rose-400 uppercase tracking-tighter transition-colors">Exit</p>
          </div>
        </button>
      </div>
    </div>
  );
}

function TopBar({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="flex h-[80px] shrink-0 items-center justify-between border-b border-slate-100 bg-white sticky top-0 z-50">
      <div className="flex h-full items-center">
        <div className="hidden lg:flex w-[260px] h-full items-center shrink-0 border-r border-slate-100 bg-white">
          <SidebarLogo />
        </div>
        <div className="flex items-center gap-4 px-4">
          <Button variant="ghost" size="icon" onClick={onMenuClick} className="lg:hidden rounded-lg"><Menu className="h-5 w-5 text-slate-600" /></Button>
        </div>
      </div>
      <div className="flex items-center gap-3 px-4 lg:px-6">
        <NotificationBell />
        <UserDropdown />
      </div>
    </header>
  );
}

function NotificationBell() {
  const { activeTenant } = useTenant();
  const [notifications, setNotifications] = useState<any[]>([]);

  const unreadCount = useMemo(() => notifications.filter(n => n.status === 'unread').length, [notifications]);

  useEffect(() => {
    async function fetchNotifs() {
      try {
        const res = await fetch("/api/notifications", {
          headers: {
            "X-Tenant-Id": activeTenant?.id || 'ferry'
          }
        });
        const data = await res.json();
        if (data.ok) setNotifications(data.notifications);
      } catch (e) { /* silent */ }
    }
    fetchNotifs();
    const interval = setInterval(fetchNotifs, 120000); // Poll every 2 minutes
    return () => clearInterval(interval);
  }, [activeTenant?.id]);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-Tenant-Id": activeTenant?.id || 'ferry'
      },
      body: JSON.stringify({ all: true })
    });
    setNotifications(notifications.map(n => ({ ...n, status: 'read' })));
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="relative h-10 w-10 flex items-center justify-center rounded-xl bg-white text-slate-400 hover:bg-slate-50 transition-all group">
          <Bell className="h-[18px] w-[18px] group-hover:scale-110 transition-transform" />
          {unreadCount > 0 && (
            <span className="absolute top-2 right-2 flex h-2 w-2 items-center justify-center rounded-full bg-blue-500 ring-2 ring-white" />
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-[380px] p-0 rounded-[32px] border-slate-200 bg-white shadow-2xl overflow-hidden mt-4 ring-1 ring-black/[0.05]">
        <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-[1rem] font-bold text-slate-900">Notifications</h3>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-[0.75rem] font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1.5 transition-colors">
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          )}
        </div>
        <div className="max-h-[440px] overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="p-16 text-center flex flex-col items-center gap-4">
              <div className="h-16 w-16 rounded-3xl bg-slate-50 flex items-center justify-center text-slate-300"><Info className="h-8 w-8" /></div>
              <p className="text-sm font-bold text-slate-400">All caught up!</p>
            </div>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className={cn("p-6 border-b border-slate-50 last:border-0 hover:bg-slate-50/80 transition-all flex gap-4", n.status === 'unread' && "bg-blue-50/40")}>
                <div className={cn("h-11 w-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm",
                  n.type === 'warning' ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600")}>
                  {n.type === 'warning' ? <CircleAlert className="h-5 w-5" /> : <Info className="h-5 w-5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[0.9rem] font-extrabold text-slate-900 leading-tight">{n.title}</p>
                  <p className="mt-1.5 text-[0.85rem] text-slate-500 leading-relaxed font-medium">{n.message}</p>
                  <div className="mt-3 flex items-center gap-2 text-[0.7rem] font-bold text-slate-400 uppercase tracking-wider">
                    <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                    <span className="h-1 w-1 rounded-full bg-slate-300" />
                    <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
                {n.status === 'unread' && <div className="h-2 w-2 rounded-full bg-blue-500 shrink-0 mt-1 shadow-[0_0_6px_rgba(59,130,246,0.6)]" />}
              </div>
            ))
          )}
        </div>
        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
          <Link href="/reports" className="text-[0.8rem] font-bold text-slate-400 hover:text-blue-600 transition-colors">Vew Activity Log</Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserDropdown() {
  const { logout, user } = useAuth();
  const displayUser = user ?? { name: appConfig.mockUserName, email: appConfig.mockUserEmail, initials: appConfig.mockUserInitials, role: appConfig.mockUserRole };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-3 rounded-full border border-slate-100 bg-white hover:bg-slate-50 transition-all group">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#3b82f6] text-white font-bold text-xs shadow-sm">{displayUser.initials}</div>
          <div className="hidden md:flex flex-col min-w-0 text-left pr-4">
            <p className="text-[0.85rem] font-bold text-slate-900 truncate leading-none capitalize">{displayUser.name.split(' ')[0]}</p>
            <p className="mt-1 text-[9px] font-medium text-slate-400 leading-none">{displayUser.role.replace('_', ' ')}</p>
          </div>
          <div className="hidden">
            <ChevronDown className="h-4 w-4 text-slate-300 ml-1 transition-transform group-hover:rotate-180" />
          </div>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 rounded-[32px] p-2 border-slate-200 bg-white shadow-2xl mt-4 ring-1 ring-black/[0.05]">
        <div className="p-5 mb-1 flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 font-black text-lg">{displayUser.initials}</div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <p className="text-[1rem] font-bold text-slate-900 truncate">{displayUser.name}</p>
            <p className="text-[0.8rem] font-medium text-slate-500 truncate">{displayUser.email}</p>
          </div>
        </div>
        <DropdownMenuSeparator className="mx-3 bg-slate-100" />
        <DropdownMenuGroup className="space-y-1 p-2">
          <DropdownMenuItem asChild>
            <Link href="/profile" className="flex items-center gap-3 rounded-2xl p-4 text-[0.9rem] font-bold text-slate-700 focus:bg-slate-50 hover:bg-slate-50 transition-colors">
              <User className="h-5 w-5 text-slate-400" /> Profile Settings
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/settings" className="flex items-center gap-3 rounded-2xl p-4 text-[0.9rem] font-bold text-slate-700 focus:bg-slate-50 hover:bg-slate-50 transition-colors">
              <Settings2 className="h-5 w-5 text-slate-400" /> System Config
            </Link>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="mx-3 bg-slate-100" />
        <div className="p-2">
          <DropdownMenuItem
            onClick={logout}
            className="flex items-center gap-3 rounded-[24px] p-4 text-[0.9rem] font-extrabold text-red-500 focus:bg-red-50 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="h-5 w-5" /> <span>Logout Account</span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}


export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <div className="flex flex-col h-dvh bg-white text-slate-900 overflow-hidden font-inter">
      <TopBar onMenuClick={() => setMobileOpen(true)} />
      <div className="flex flex-1 overflow-hidden">
        <aside className="hidden lg:flex w-[260px] shrink-0 border-r border-[#090e1a] bg-[#090e1a]"><NavContent /></aside>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-[260px] p-0 border-0 bg-[#090e1a]">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <NavContent onNavigate={() => setMobileOpen(false)} />
          </SheetContent>
        </Sheet>
        <main className="flex flex-1 flex-col overflow-y-auto bg-slate-50/[0.15] p-6 lg:p-8">
          <div className="w-full max-w-[1400px] mx-auto flex-1">
            {children}
          </div>
          <div className="w-full max-w-[1400px] mx-auto mt-auto"><PageFooter /></div>
        </main>
      </div>
    </div>
  );
}

