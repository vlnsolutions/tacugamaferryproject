"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { AuditLog } from "@/lib/types";
import { format } from "date-fns";
import { cn } from "@/lib/utils";


interface AuditLogDetailsProps {
  log: AuditLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AuditLogDetails({ log, open, onOpenChange }: AuditLogDetailsProps) {
  if (!log) return null;

  const previous = log.details?.previous || {};
  const current = log.details?.current || log.details || {};
  
  const allKeys = Array.from(new Set([...Object.keys(previous), ...Object.keys(current)]))
    .filter(key => key !== 'updatedAt' && key !== 'createdAt');

  const formattedDate = log.createdAt ? format(new Date(log.createdAt), "dd-MM-yyyy HH:mm:ss") : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent 
        showCloseButton={true}
        className="max-w-[720px] w-[92vw] max-h-[65vh] h-auto p-0 overflow-hidden border-none rounded-2xl bg-white shadow-2xl flex flex-col sm:max-w-[720px]"
      >
        <div className="relative p-6 font-sans text-[#4e5e7a] flex-1 overflow-y-auto sidebar-scrollbar">


            {/* Modal Title */}
            <DialogTitle className="text-[28px] font-medium text-[#4e5e7a] mb-10">View Log</DialogTitle>

            {/* Header Summary Box */}
            <div className="mb-14 border border-[#e3e6f0]">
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
                            <td className="px-6 py-6 text-[15px] text-[#6e707e]">{formattedDate}</td>
                        </tr>
                    </tbody>
                </table>
            </div>

            {/* Details Section */}
            <div>
                <h3 className="text-[26px] font-medium text-[#4e5e7a] mb-10">Details</h3>
                <div className="border border-[#e3e6f0] mb-20">
                    <table className="w-full border-collapse">
                        <thead>
                            <tr className="bg-white border-b border-[#e3e6f0]">
                                <th className="px-6 py-3.5 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-[20%] border-r border-[#e3e6f0]">#</th>
                                <th className="px-6 py-3.5 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-[40%] border-r border-[#e3e6f0]">PREVIOUS DATA</th>
                                <th className="px-6 py-3.5 text-[13px] font-bold text-[#b4bdce] uppercase text-left w-[40%]">CURRENT DATA</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white">
                            {allKeys.map((key) => {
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
      </DialogContent>
    </Dialog>
  );
}




