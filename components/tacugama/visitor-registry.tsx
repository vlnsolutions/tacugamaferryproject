"use client";

import { useState, useEffect, useMemo } from "react";
import { 
  Users, 
  Search, 
  Plus, 
  Globe, 
  Phone, 
  Mail, 
  UserCircle, 
  Calendar,
  ChevronRight,
  Filter,
  MoreVertical,
  X,
  CheckCircle2,
  AlertCircle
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { GuestProfile } from "@/lib/types";

export function VisitorRegistry() {
  const [guests, setGuests] = useState<GuestProfile[]>([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    country: "Sierra Leone",
    category: "Tourist",
    notes: ""
  });

  const fetchGuests = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/tacugama/guests");
      const data = await res.json();
      if (data.ok) setGuests(data.guests);
    } catch (error) {
      toast.error("Failed to load visitor registry");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGuests();
  }, []);

  const filteredGuests = useMemo(() => {
    return guests.filter(g => 
      g.name.toLowerCase().includes(search.toLowerCase()) ||
      g.phone?.includes(search) ||
      g.country.toLowerCase().includes(search.toLowerCase())
    );
  }, [guests, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return toast.error("Guest name is required");
    
    setIsSaving(true);
    try {
      const res = await fetch("/api/tacugama/guests", {
        method: "POST",
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.ok) {
        toast.success("Guest profile saved successfully");
        setIsAddOpen(false);
        setFormData({ name: "", phone: "", email: "", country: "Sierra Leone", category: "Tourist", notes: "" });
        fetchGuests();
      } else {
        toast.error(data.error || "Failed to save profile");
      }
    } catch (error) {
      toast.error("An error occurred while saving");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm ring-1 ring-black/[0.02]">
        <div className="flex items-center gap-6">
          <div className="h-16 w-16 rounded-[24px] bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 ring-4 ring-emerald-50">
            <Users className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Visitor Registry</h1>
            <p className="text-slate-500 font-bold text-sm flex items-center gap-2 mt-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> 
              {guests.length} Registered Guests &bull; Tacugama Sanctuary
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="h-14 px-8 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-lg shadow-emerald-600/20 flex items-center gap-3 transition-all active:scale-[0.98]">
                <Plus className="h-5 w-5" /> New Registration
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px] rounded-[32px] border-none p-0 overflow-hidden shadow-2xl">
              <form onSubmit={handleSave}>
                <div className="p-8 bg-emerald-600 text-white">
                  <DialogHeader>
                    <DialogTitle className="text-2xl font-black text-white">Register Visitor</DialogTitle>
                    <DialogDescription className="text-emerald-100 font-medium">Create a professional guest profile for Tacugama.</DialogDescription>
                  </DialogHeader>
                </div>
                
                <div className="p-8 space-y-6 bg-white">
                  <div className="space-y-2">
                    <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Full Name</Label>
                    <Input 
                      placeholder="e.g. John Doe" 
                      className="h-12 rounded-xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Phone Number</Label>
                      <Input 
                        placeholder="+232..." 
                        className="h-12 rounded-xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold"
                        value={formData.phone}
                        onChange={e => setFormData({...formData, phone: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Visitor Category</Label>
                      <Select 
                        value={formData.category} 
                        onValueChange={(v: string) => setFormData({...formData, category: v as any})}
                      >
                        <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50/50 font-bold text-slate-700">
                          <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl border-slate-100">
                          <SelectItem value="Tourist" className="font-bold py-3">Tourist</SelectItem>
                          <SelectItem value="Volunteer" className="font-bold py-3">Volunteer</SelectItem>
                          <SelectItem value="Researcher" className="font-bold py-3">Researcher</SelectItem>
                          <SelectItem value="School Group" className="font-bold py-3">School Group</SelectItem>
                          <SelectItem value="Lodge Guest" className="font-bold py-3">Lodge Guest</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Country of Residence</Label>
                    <Input 
                      placeholder="e.g. Sierra Leone" 
                      className="h-12 rounded-xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold"
                      value={formData.country}
                      onChange={e => setFormData({...formData, country: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[11px] font-black uppercase tracking-widest text-slate-400">Visitor Notes</Label>
                    <Input 
                      placeholder="Allergies, preferences, or special requests..." 
                      className="h-12 rounded-xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold"
                      value={formData.notes}
                      onChange={e => setFormData({...formData, notes: e.target.value})}
                    />
                  </div>
                </div>

                <div className="px-8 pb-8 bg-white flex justify-end gap-3">
                  <Button type="button" variant="ghost" onClick={() => setIsAddOpen(false)} className="h-12 rounded-xl font-bold text-slate-400">Cancel</Button>
                  <Button disabled={isSaving} className="h-12 px-8 rounded-xl bg-slate-900 text-white font-black shadow-lg">
                    {isSaving ? "Saving..." : "Create Profile"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Main List Section */}
      <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden ring-1 ring-black/[0.02]">
        <div className="p-8 border-b border-slate-50 bg-slate-50/30 flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input 
              placeholder="Search by name, phone, or country..." 
              className="h-14 pl-12 rounded-2xl border-slate-100 bg-white shadow-sm font-bold text-lg"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button variant="outline" className="h-14 w-14 rounded-2xl border-slate-100 bg-white shadow-sm hover:bg-slate-50 text-slate-400">
            <Filter className="h-5 w-5" />
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-50">
                <th className="px-8 py-6 text-[11px] font-black uppercase tracking-widest text-slate-400">Visitor Profile</th>
                <th className="px-8 py-6 text-[11px] font-black uppercase tracking-widest text-slate-400">Origin</th>
                <th className="px-8 py-6 text-[11px] font-black uppercase tracking-widest text-slate-400">Category</th>
                <th className="px-8 py-6 text-[11px] font-black uppercase tracking-widest text-slate-400 text-right">Registered</th>
                <th className="px-8 py-6 text-[11px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-8 py-32 text-center text-slate-400 font-bold italic animate-pulse">
                    Retrieving visitor registry...
                  </td>
                </tr>
              ) : filteredGuests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-32 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="h-16 w-16 rounded-[24px] bg-slate-50 flex items-center justify-center text-slate-200">
                        <UserCircle className="h-8 w-8" />
                      </div>
                      <p className="text-slate-400 font-bold">No visitors found matching your search</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredGuests.map((guest) => (
                  <tr key={guest.id} className="group hover:bg-slate-50/50 transition-all">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-700 font-black shadow-sm group-hover:scale-110 transition-transform">
                          {guest.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-[1rem] font-black text-slate-900 group-hover:text-emerald-700 transition-colors leading-tight">{guest.name}</p>
                          <p className="text-xs font-bold text-slate-400 flex items-center gap-1.5 mt-1">
                            <Phone className="h-3 w-3" /> {guest.phone || "No contact info"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2">
                        <Globe className="h-4 w-4 text-slate-300" />
                        <span className="text-sm font-black text-slate-600 tracking-tight">{guest.country}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <Badge className={cn(
                        "rounded-lg px-3 py-1 font-black text-[10px] uppercase tracking-wider",
                        guest.category === 'Volunteer' ? "bg-blue-100 text-blue-700 hover:bg-blue-100" :
                        guest.category === 'Researcher' ? "bg-amber-100 text-amber-700 hover:bg-amber-100" :
                        guest.category === 'Lodge Guest' ? "bg-purple-100 text-purple-700 hover:bg-purple-100" :
                        "bg-emerald-100 text-emerald-700 hover:bg-emerald-100"
                      )}>
                        {guest.category}
                      </Badge>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex flex-col items-end">
                        <p className="text-sm font-black text-slate-900 tracking-tight">{new Date(guest.createdAt).toLocaleDateString('en-GB')}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Registration Date</p>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-300 hover:text-slate-900 hover:bg-white shadow-sm border border-transparent hover:border-slate-100">
                        <MoreVertical className="h-5 w-5" />
                      </Button>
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
