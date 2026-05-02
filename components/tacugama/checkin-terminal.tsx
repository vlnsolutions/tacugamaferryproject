"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  MapPin, 
  Search, 
  Plus, 
  UserPlus, 
  LogOut, 
  Clock, 
  Users, 
  CheckCircle2, 
  AlertCircle,
  Activity,
  ArrowRight,
  TrendingUp,
  History,
  ShieldCheck,
  Scan,
  RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogDescription,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { GuestProfile, VisitorEntry } from "@/lib/types";

// ... (in handleCheckin use: onValueChange={(v: string) => ...})

export function CheckinTerminal() {
  const [entries, setEntries] = useState<VisitorEntry[]>([]);
  const [guests, setGuests] = useState<GuestProfile[]>([]);
  const [stats, setStats] = useState({ currentlyInside: 0, totalToday: 0, capacityLimit: 100 });
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckinOpen, setIsCheckinOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [checkinData, setCheckinData] = useState({
    guestId: "",
    groupSize: "1",
    saleId: ""
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [entriesRes, guestsRes, statsRes] = await Promise.all([
        fetch("/api/tacugama/visitors"),
        fetch("/api/tacugama/guests"),
        fetch("/api/tacugama/visitors?mode=stats")
      ]);
      
      const [entriesData, guestsData, statsData] = await Promise.all([
        entriesRes.json(),
        guestsRes.json(),
        statsRes.json()
      ]);
      
      if (entriesData.ok) setEntries(entriesData.entries);
      if (guestsData.ok) setGuests(guestsData.guests);
      if (statsData.ok) setStats(statsData.stats);
    } catch (error) {
      toast.error("Failed to sync terminal data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Auto-sync every 30s
    return () => clearInterval(interval);
  }, []);

  const currentlyInside = useMemo(() => {
    return entries.filter(e => e.status === 'checked_in');
  }, [entries]);

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkinData.guestId) return toast.error("Please select a guest");
    
    setIsSaving(true);
    try {
      const res = await fetch("/api/tacugama/visitors", {
        method: "POST",
        body: JSON.stringify({
          ...checkinData,
          groupSize: parseInt(checkinData.groupSize)
        })
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Visitor checked in successfully");
        setIsCheckinOpen(false);
        setCheckinData({ guestId: "", groupSize: "1", saleId: "" });
        fetchData();
      } else {
        toast.error(data.error || "Check-in failed");
      }
    } catch (error) {
      toast.error("An error occurred during check-in");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCheckout = async (id: string) => {
    try {
      const res = await fetch("/api/tacugama/visitors", {
        method: "PUT",
        body: JSON.stringify({ id })
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Visitor checked out");
        fetchData();
      } else {
        toast.error("Check-out failed");
      }
    } catch (error) {
      toast.error("Network error during check-out");
    }
  };

  const capacityPercentage = Math.min((stats.currentlyInside / stats.capacityLimit) * 100, 100);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Dashboard Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-slate-900 rounded-[32px] p-8 text-white shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl -mr-32 -mt-32" />
          
          <div className="relative flex flex-col h-full justify-between gap-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/10">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-lg font-black tracking-tight leading-none">Security Control</h2>
                  <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest mt-1">Live Sanctuary Occupancy</p>
                </div>
              </div>
              <Button onClick={fetchData} variant="ghost" className="h-10 w-10 rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all text-white/60 p-0">
                <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
              </Button>
            </div>

            <div className="space-y-4">
              <div className="flex items-baseline justify-between">
                <div className="flex items-baseline gap-2">
                  <span className="text-6xl font-black tracking-tighter tabular-nums">{stats.currentlyInside}</span>
                  <span className="text-xl font-bold text-white/40 tracking-tight">/ {stats.capacityLimit} Guests Inside</span>
                </div>
                <Badge className={cn(
                  "h-8 px-4 rounded-lg font-black text-[10px] uppercase tracking-widest border-none",
                  capacityPercentage > 80 ? "bg-rose-500 text-white" : "bg-emerald-500 text-white"
                )}>
                  {capacityPercentage > 80 ? "High Capacity" : "Optimal Limit"}
                </Badge>
              </div>
              
              <div className="h-3 w-full bg-white/10 rounded-full overflow-hidden">
                <div 
                  className={cn(
                    "h-full transition-all duration-1000 ease-out",
                    capacityPercentage > 80 ? "bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,0.6)]" : "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.6)]"
                  )}
                  style={{ width: `${capacityPercentage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-white/5 pt-6">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-white/60"><TrendingUp className="h-5 w-5" /></div>
                <div>
                  <p className="text-xl font-black tabular-nums">{stats.totalToday}</p>
                  <p className="text-[9px] font-black uppercase tracking-widest text-white/30">Total Entry Today</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-white/60"><History className="h-5 w-5" /></div>
                <div>
                  <p className="text-xl font-black tabular-nums">72m</p>
                  <p className="text-[9px] font-black uppercase tracking-widest text-white/30">Avg. Stay Duration</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <Dialog open={isCheckinOpen} onOpenChange={setIsCheckinOpen}>
            <DialogTrigger asChild>
              <button className="flex-1 bg-white hover:bg-emerald-50 border border-slate-100 rounded-[32px] p-6 shadow-sm group transition-all text-left">
                <div className="h-14 w-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform mb-4">
                  <UserPlus className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-black text-slate-900 leading-tight">Visitor Check-in</h3>
                <p className="text-sm font-bold text-slate-500 mt-1">Register a new arrival at the gate.</p>
                <div className="mt-6 flex items-center gap-2 text-emerald-600 font-black text-xs uppercase tracking-widest">
                  Start Entry Process <ArrowRight className="h-3 w-3" />
                </div>
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[450px] rounded-[32px] border-none p-0 overflow-hidden shadow-2xl">
              <form onSubmit={handleCheckin}>
                <div className="p-8 bg-slate-900 text-white">
                  <DialogHeader>
                    <div className="h-12 w-12 rounded-xl bg-emerald-500 flex items-center justify-center mb-4"><Scan className="h-6 w-6" /></div>
                    <DialogTitle className="text-2xl font-black text-white">Gate Entry</DialogTitle>
                    <DialogDescription className="text-white/50 font-medium">Link a registered guest to this sanctuary visit.</DialogDescription>
                  </DialogHeader>
                </div>
                
                <div className="p-8 space-y-6 bg-white">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Select Visitor Profile</Label>
                    <Select 
                      value={checkinData.guestId} 
                      onValueChange={(v: string) => setCheckinData({...checkinData, guestId: v})}
                    >
                      <SelectTrigger className="h-14 rounded-2xl border-slate-100 bg-slate-50/50 font-bold text-lg text-slate-900">
                        <SelectValue placeholder="Search visitor by name..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-2xl border-slate-100 p-2 shadow-2xl">
                        {guests.map(g => (
                          <SelectItem key={g.id} value={g.id} className="rounded-xl py-3 font-bold">
                            {g.name} ({g.country})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Total Group Size</Label>
                    <Input 
                      type="number" 
                      min="1"
                      className="h-14 rounded-2xl border-slate-100 bg-slate-50/50 font-black text-lg text-center"
                      value={checkinData.groupSize}
                      onChange={e => setCheckinData({...checkinData, groupSize: e.target.value})}
                    />
                  </div>
                </div>

                <div className="px-8 pb-8 bg-white flex flex-col gap-3">
                  <Button disabled={isSaving || !checkinData.guestId} className="h-14 rounded-2xl bg-slate-900 text-white font-black shadow-lg">
                    {isSaving ? "Authorizing..." : "Confirm Entrance"}
                  </Button>
                  <Button type="button" variant="ghost" onClick={() => setIsCheckinOpen(false)} className="h-10 rounded-xl font-bold text-slate-400">Discard</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>

          <button className="flex-1 bg-white hover:bg-slate-50 border border-slate-100 rounded-[32px] p-6 shadow-sm group transition-all text-left">
            <div className="h-14 w-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center group-hover:scale-110 transition-transform mb-4">
              <Scan className="h-7 w-7" />
            </div>
            <h3 className="text-xl font-black text-slate-900 leading-tight">Scan QR Ticket</h3>
            <p className="text-sm font-bold text-slate-500 mt-1">Coming soon: Automated scan check-in.</p>
          </button>
        </div>
      </div>

      {/* Live List Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-8 bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden ring-1 ring-black/[0.02]">
          <div className="p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/20">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="text-lg font-black text-slate-900">Live Entry List</h3>
            </div>
            <div className="text-xs font-black text-slate-400 uppercase tracking-widest">{currentlyInside.length} Groups Inside</div>
          </div>

          <div className="p-2 divide-y divide-slate-50">
            {currentlyInside.length === 0 ? (
              <div className="py-24 text-center">
                <p className="text-slate-300 font-bold italic">Sanctuary is currently empty</p>
              </div>
            ) : (
              currentlyInside.map((entry) => (
                <div key={entry.id} className="p-6 flex items-center justify-between hover:bg-slate-50/50 transition-all rounded-3xl group">
                  <div className="flex items-center gap-6">
                    <div className="relative">
                      <div className="h-14 w-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                        <Users className="h-6 w-6" />
                      </div>
                      <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-lg bg-emerald-500 border-2 border-white flex items-center justify-center text-[10px] font-black text-white">
                        {entry.groupSize}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-lg font-black text-slate-900 group-hover:text-emerald-700 transition-colors leading-tight">{entry.guestName}</h4>
                      <div className="flex items-center gap-3 mt-1.5">
                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                           <Clock className="h-3 w-3" /> In: {new Date(entry.checkInAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                         </span>
                         <span className="h-1 w-1 rounded-full bg-slate-300" />
                         <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">By: {entry.checkedInBy}</span>
                      </div>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={() => handleCheckout(entry.id)}
                    className="h-12 px-6 rounded-2xl bg-white border border-slate-100 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 text-slate-500 font-black text-xs uppercase tracking-wider transition-all shadow-sm flex items-center gap-2"
                  >
                    <LogOut className="h-4 w-4" /> Check-out
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="md:col-span-4 space-y-6">
          <div className="bg-white rounded-[32px] p-8 border border-slate-100 shadow-sm ring-1 ring-black/[0.02]">
            <div className="flex items-center gap-3 mb-6">
              <Activity className="h-5 w-5 text-blue-500" />
              <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Sanctuary Health</h3>
            </div>
            
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                <p className="text-[10px] font-black text-blue-600/60 uppercase tracking-widest">Peak Visit Time</p>
                <p className="text-xl font-black text-blue-700 mt-1">11:30 AM - 1:00 PM</p>
              </div>
              
              <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                <p className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest">Avg. Chimp Stress Level</p>
                <p className="text-xl font-black text-emerald-700 mt-1">Low (Optimal)</p>
              </div>
            </div>
          </div>

          <div className="bg-emerald-600 rounded-[32px] p-8 text-white shadow-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16 transition-transform group-hover:scale-150 duration-700" />
            <h3 className="text-lg font-black leading-tight relative">Ready for Reports?</h3>
            <p className="text-emerald-100/60 text-sm font-medium mt-2 relative">Generate your weekly revenue and visitor analysis in one click.</p>
            <Button className="w-full mt-6 h-12 bg-white text-emerald-700 hover:bg-emerald-50 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-black/10 relative transition-all active:scale-[0.98]">
              Export Data PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
