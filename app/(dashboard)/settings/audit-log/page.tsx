"use client";

import { useEffect, useState, useMemo } from "react";
import { fetchAuditLogs, fetchUsers } from "@/lib/client/ticketing-api";
import { AuditLog, AppUser } from "@/lib/types";
import { format } from "date-fns";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [userFilter, setUserFilter] = useState("all");
  const router = useRouter();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      setLoading(true);
      const [logsData, usersData] = await Promise.all([
        fetchAuditLogs(),
        fetchUsers()
      ]);
      setLogs(logsData);
      setUsers(usersData);
    } catch (error: any) {
      toast.error("Failed to load page data");
    } finally {
      setLoading(false);
    }
  }

  const filteredLogs = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();
    const singularSearch = searchTerm.endsWith('s') ? searchTerm.slice(0, -1) : searchTerm;

    return logs.filter(log => {
      if (!searchTerm) return true;

      const entityType = log.entityType.toLowerCase();
      const action = log.action.toLowerCase();
      const performedBy = log.performedBy.toLowerCase();
      const entityId = log.entityId.toLowerCase();
      
      // Check for direct matches or singular/plural overlaps
      const matchModule = 
        entityType.includes(searchTerm) || 
        searchTerm.includes(entityType) ||
        (entityType + 's').includes(searchTerm);

      const matchSearch = 
        matchModule ||
        action.includes(searchTerm) ||
        performedBy.includes(searchTerm) ||
        entityId.includes(searchTerm);
        
      const matchUser = userFilter === "all" || performedBy === userFilter.toLowerCase();
      
      return matchSearch && matchUser;
    });
  }, [logs, search, userFilter]);

  function handleViewDetails(log: AuditLog) {
    router.push(`/settings/audit-log/${log.id}`);
  }

  return (
    <div className="p-8 bg-[#f8f9fc] min-h-screen font-sans text-[#4e5e7a]">
      {/* Header & Filter Rows */}
      <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
        <h1 className="text-2xl font-bold text-[#4e5e7a]">Activity Logs</h1>
        
        <div className="flex flex-col gap-2">
            {/* Filter Row 1 */}
            <div className="flex items-center gap-2">
                <select 
                    value={userFilter} 
                    onChange={(e) => setUserFilter(e.target.value)}
                    className="h-10 px-3 bg-white border border-[#b7d0e4] rounded text-sm min-w-[180px] focus:outline-none focus:border-[#337ab7]"
                >
                    <option value="all">Select User</option>
                    {users.map(u => <option key={u.id} value={u.email}>{u.email}</option>)}
                </select>
                <input type="date" className="h-10 px-3 bg-white border border-[#b7d0e4] rounded text-sm w-[160px]" />
                <input type="date" className="h-10 px-3 bg-white border border-[#b7d0e4] rounded text-sm w-[160px]" />
                <button className="h-10 px-4 bg-[#337ab7] text-white font-bold rounded text-xs min-w-[60px] hover:bg-[#286090]">Excel</button>
            </div>
            
            {/* Filter Row 2 */}
            <div className="flex items-center gap-2">
                <select className="h-10 px-3 bg-white border border-[#b7d0e4] rounded text-sm min-w-[180px] focus:outline-none focus:border-[#337ab7]">
                    <option value="all">Select User</option>
                </select>
                <input type="date" className="h-10 px-3 bg-white border border-[#b7d0e4] rounded text-sm w-[160px]" />
                <input type="date" className="h-10 px-3 bg-white border border-[#b7d0e4] rounded text-sm w-[160px]" />
                <button className="h-10 px-4 bg-[#337ab7] text-white font-bold rounded text-xs min-w-[60px] hover:bg-[#286090]">PDF</button>
            </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="bg-white border border-[#d1dbe5] rounded-sm shadow-sm overflow-hidden">
        {/* Table Controls (Show entries & Search) */}
        <div className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-1 text-sm text-[#4e73df] font-bold">
                Show 
                <select className="mx-1 h-8 px-2 border border-[#d1dbe5] rounded bg-white font-normal text-[#6e707e]">
                    <option>10</option>
                    <option>25</option>
                    <option>50</option>
                </select> 
                entries
            </div>
            
            <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#4e73df]">Search:</span>
                <input 
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 px-3 border border-[#d1dbe5] rounded focus:outline-none focus:border-[#4e73df] w-[180px]"
                />
            </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-t border-[#d1dbe5]">
            <thead>
              <tr className="bg-white">
                 {[
                    { label: "ID", sortable: true },
                    { label: "USER", sortable: false },
                    { label: "MODULE", sortable: false },
                    { label: "MESSAGE", sortable: false },
                    { label: "DATE", sortable: false },
                    { label: "VIEW", sortable: false }
                 ].map((h, i) => (
                    <th key={i} className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#4e5e7a] border-b border-[#d1dbe5] bg-white relative">
                        <div className="flex items-center justify-between gap-1 pr-4">
                            {h.label}
                            <div className="flex flex-col text-[8px] opacity-30">
                                <span className={i === 0 ? "opacity-100" : ""}>▲</span>
                                <span className={i === 0 ? "opacity-100" : ""}>▼</span>
                            </div>
                        </div>
                    </th>
                 ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efefef]">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Loading records...</td></tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-20 text-center text-[#94a3b8]">No records found.</td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => (
                  <tr key={log.id} className="hover:bg-[#f8f9fc] transition-colors odd:bg-white even:bg-[#fcfcff]">
                    <td className="px-4 py-4 text-[13px] text-[#6e707e]">
                      {idx + 1}
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#6e707e]">
                      {log.performedBy}
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#6e707e]">
                       {log.entityType}s
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#6e707e]">
                       {log.action.replace('_', ' ')} item having id {log.entityId}.
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[#6e707e]">
                       {format(new Date(log.createdAt), "dd-MM-yyyy HH:mm:ss")}
                    </td>
                    <td className="px-4 py-4">
                       <button 
                         onClick={() => handleViewDetails(log)}
                         className="h-8 px-4 bg-[#337ab7] text-white font-bold rounded text-xs hover:bg-[#286090] transition-colors"
                        >
                         View
                       </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

