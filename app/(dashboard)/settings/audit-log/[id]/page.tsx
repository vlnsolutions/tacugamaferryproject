"use client";

import { use, useEffect, useState } from "react";
import { fetchAuditLog } from "@/lib/client/inventory-api";
import { AuditLog } from "@/lib/types";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Loader2, ArrowLeft, History } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AuditLogDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const [log, setLog] = useState<AuditLog | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const data = await fetchAuditLog(id);
        setLog(data);
      } catch (error) {
        console.error("Failed to load audit log:", error);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#316df1]" />
      </div>
    );
  }

  if (!log) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px] gap-4">
        <div className="p-4 rounded-full bg-slate-50 text-slate-300">
           <History className="h-12 w-12" />
        </div>
        <p className="text-slate-500 font-medium">Log record not found</p>
        <Link href="/settings/audit-log">
          <Button variant="outline">Back to Audit Logs</Button>
        </Link>
      </div>
    );
  }

  const previous = log.details?.previous || {};
  const current = log.details?.current || log.details || {};
  
  const allKeys = Array.from(new Set([...Object.keys(previous), ...Object.keys(current)]))
    .filter(key => key !== 'updatedAt' && key !== 'createdAt');

  const formattedDate = log.createdAt ? format(new Date(log.createdAt), "dd-MM-yyyy HH:mm:ss") : "";

  return (
    <div className="flex flex-col gap-6 max-w-[1280px] mx-auto">
       <div className="flex items-center justify-between mb-2">
          <Link href="/settings/audit-log">
             <Button variant="ghost" size="sm" className="gap-2 text-slate-500 hover:text-slate-900 rounded-full px-4">
                <ArrowLeft className="h-4 w-4" />
                Back to Activity Trail
             </Button>
          </Link>
          
          <div className="flex items-center gap-2 px-4 py-1.5 bg-blue-50/50 rounded-full border border-blue-100">
             <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
             <span className="text-[0.7rem] font-bold text-blue-600 uppercase tracking-tight">Verified Audit Record</span>
          </div>
       </div>

       <div className="bg-white border border-[#dde5f1] rounded-[22px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden">
          {/* Header Banner */}
          <div className="h-2 bg-[linear-gradient(90deg,#316df1_0%,#4e81f5_100%)] w-full" />
          
          <div className="p-10 md:p-14 font-sans text-[#4e5e7a]">
             
             {/* Header Section */}
             <div className="mb-16">
                <div className="flex items-center gap-3 mb-6">
                   <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                      <History className="h-5 w-5" />
                   </div>
                   <h1 className="text-[2rem] font-bold tracking-tight text-[#111827]">View Log</h1>
                </div>
                
                <div className="overflow-hidden rounded-xl border border-[#e3e6f0]">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-white border-b border-[#e3e6f0]">
                                <th className="px-6 py-4 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-1/4 border-r border-[#e3e6f0]">USER</th>
                                <th className="px-6 py-4 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-1/4 border-r border-[#e3e6f0]">MODULE</th>
                                <th className="px-6 py-4 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-1/4 border-r border-[#e3e6f0]">MESSAGE</th>
                                <th className="px-6 py-4 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-1/4">DATE</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="bg-white">
                                <td className="px-6 py-6 text-[15px] text-[#6e707e] border-r border-[#e3e6f0]">{log.performedBy}</td>
                                <td className="px-6 py-6 text-[15px] text-[#6e707e] border-r border-[#e3e6f0] capitalize">{log.entityType}s</td>
                                <td className="px-6 py-6 text-[15px] text-[#6e707e] border-r border-[#e3e6f0]">Modified item having id {log.entityId}.</td>
                                <td className="px-6 py-6 text-[15px] text-[#6e707e] font-mono">{formattedDate}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
             </div>

             {/* Details Section */}
             <div className="mt-16">
                <h2 className="text-[26px] font-medium text-[#4e5e7a] mb-10">Details</h2>
                
                <div className="overflow-hidden rounded-xl border border-[#e3e6f0]">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-white border-b border-[#e3e6f0]">
                                <th className="px-6 py-3.5 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-[20%] border-r border-[#e3e6f0]">#</th>
                                <th className="px-6 py-3.5 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-[40%] border-r border-[#e3e6f0]">PREVIOUS DATA</th>
                                <th className="px-6 py-3.5 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-[40%]">CURRENT DATA</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {allKeys.length === 0 ? (
                               <tr>
                                  <td colSpan={3} className="px-6 py-10 text-center text-slate-400 italic">No structured data changes recorded</td>
                               </tr>
                            ) : allKeys.map((key) => {
                                const prevVal = previous[key];
                                const currVal = current[key];
                                const hasChanged = JSON.stringify(prevVal) !== JSON.stringify(currVal);

                                return (
                                    <tr key={key} className="border-b border-[#e3e6f0] last:border-b-0">
                                        <td className="px-6 py-4.5 text-[15px] text-[#6e707e] font-bold border-r border-[#e3e6f0]">{key}</td>
                                        <td className="px-6 py-4.5 text-[15px] text-[#6e707e] border-r border-[#e3e6f0]">
                                            {prevVal !== undefined && prevVal !== null ? String(prevVal) : ''}
                                        </td>
                                        <td className={cn(
                                            "px-6 py-4.5 text-[15px] text-[#6e707e]",
                                            hasChanged ? "bg-[#fff9c4]" : ""
                                        )}>
                                            {currVal !== undefined && currVal !== null ? String(currVal) : ''}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
             </div>

          </div>
       </div>
    </div>
  );
}
