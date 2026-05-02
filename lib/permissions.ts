export type PermissionRow = {
  module: string;
  action: string;
  description: string;
};

export const permissionRows: PermissionRow[] = [
  // Ferry Platform
  { module: "Ferry Dashboard", action: "View", description: "Access Ferry operational command center" },
  { module: "Ferry Sales", action: "Issue Ticket", description: "Issue new ferry tickets and reservations" },
  { module: "Ferry Sales", action: "Process Refund", description: "Process ferry ticket refunds" },
  { module: "Ferry Sales", action: "Manage Trips", description: "Manage ferry schedules and trips" },
  { module: "Ferry Sales", action: "Control Boarding", description: "Authorize ferry boarding" },
  { module: "Ferry Sales", action: "View Ledger", description: "View ferry transaction history" },
  { module: "Ferry Reports", action: "View Analytics", description: "Access ferry operational analytics" },

  // Tacugama Platform
  { module: "Tacugama Dashboard", action: "View", description: "Access Tacugama operational command center" },
  { module: "Tacugama Sales", action: "Issue Ticket", description: "Issue new Tacugama tickets/tours" },
  { module: "Tacugama Visitor", action: "Registry Access", description: "Manage Tacugama guest profiles" },
  { module: "Tacugama Check-in", action: "Terminal Control", description: "Manage Tacugama visitor entry" },
  { module: "Tacugama Reports", action: "View Analytics", description: "Access Tacugama operational analytics" },

  // Master Data & Registry (Shared/System)
  { module: "Master Data", action: "Manage Fleet", description: "Add or edit vessels and vehicles" },
  { module: "Master Data", action: "Manage Taxonomy", description: "Manage ticket types and categories" },
  
  // System Settings
  { module: "Settings", action: "Manage Personnel", description: "Manage staff accounts and roles" },
  { module: "Settings", action: "Configure System", description: "Modify core system rules" },
  { module: "Settings", action: "View Logs", description: "View system audit logs" },
];
