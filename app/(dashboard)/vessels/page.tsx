"use client";

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { 
  Plus, 
  Search, 
  Ship, 
  Users, 
  Truck, 
  Trash2,
  AlertCircle,
  CheckCircle2,
  History,
  Anchor
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTenant } from '@/hooks/use-tenant';
import { fetchVessels, createVessel, deleteVessel } from '@/lib/client/ticketing-api';
import { toast } from 'sonner';

export default function VesselsPage() {
  const { activeTenant } = useTenant();
  const [vessels, setVessels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [newVessel, setNewVessel] = useState({ name: '', capacity: 0, vehicleCapacity: 0 });

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await fetchVessels(activeTenant?.id);
      setVessels(data);
    } catch (err) {
      toast.error("Failed to load fleet data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeTenant]);

  const handleCreate = async () => {
    if (!newVessel.name || newVessel.capacity <= 0) {
      toast.error("Please provide name and capacity");
      return;
    }
    try {
      await createVessel({
        ...newVessel,
        tenantId: activeTenant?.id || ""
      });
      toast.success("Vessel added to fleet");
      setIsAdding(false);
      setNewVessel({ name: '', capacity: 0, vehicleCapacity: 0 });
      loadData();
    } catch (err) {
      toast.error("Failed to add vessel");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to decommission this vessel?")) return;
    try {
      await deleteVessel(id);
      toast.success("Vessel decommissioned");
      loadData();
    } catch (err) {
      toast.error("Failed to delete vessel");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <PageHeader
        title="Fleet & Resource Registry"
        description={`Manage physical operational assets, including ${activeTenant?.slug === 'ferry' ? 'vessels' : 'expedition vehicles'} and capacity for ${activeTenant?.name || 'the platform'}.`}
        actions={
          <Button onClick={() => setIsAdding(true)} size="sm" className="rounded-xl font-bold shadow-lg shadow-primary/20">
            <Plus className="h-4 w-4 mr-2" /> Commission Asset
          </Button>
        }
      />

      {/* Fleet Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center">
              <Ship className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-[0.7rem] font-bold text-slate-400 uppercase tracking-widest">Active {activeTenant?.slug === 'ferry' ? 'Fleet' : 'Resources'}</p>
              <p className="text-2xl font-black text-slate-900">{vessels.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-green-50 flex items-center justify-center">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-[0.7rem] font-bold text-slate-400 uppercase tracking-widest">Total Capacity</p>
              <p className="text-2xl font-black text-slate-900">
                {vessels.reduce((acc, v) => acc + (v.capacity || 0), 0).toLocaleString()} Pax
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-purple-50 flex items-center justify-center">
              <Truck className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <p className="text-[0.7rem] font-bold text-slate-400 uppercase tracking-widest">{activeTenant?.slug === 'ferry' ? 'Vehicle Deck Space' : 'Equipment Capacity'}</p>
              <p className="text-2xl font-black text-slate-900">
                {vessels.reduce((acc, v) => acc + (v.vehicleCapacity || 0), 0).toLocaleString()} Units
              </p>
            </div>
          </div>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white p-8 rounded-[32px] border-2 border-primary/20 shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="flex items-center gap-2 mb-6">
             <Anchor className="h-5 w-5 text-primary" />
             <h3 className="text-lg font-black text-slate-900">Commission New Resource</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-[0.7rem] font-bold text-slate-500 uppercase ml-1">Resource Name</label>
              <input 
                type="text" 
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border-none text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                placeholder={activeTenant?.slug === 'ferry' ? "e.g. MV Mahera" : "e.g. Expedition Truck A"}
                value={newVessel.name}
                onChange={(e) => setNewVessel({...newVessel, name: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[0.7rem] font-bold text-slate-500 uppercase ml-1">Passenger Capacity</label>
              <input 
                type="number" 
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border-none text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                placeholder="200"
                value={newVessel.capacity || ''}
                onChange={(e) => setNewVessel({...newVessel, capacity: parseInt(e.target.value) || 0})}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[0.7rem] font-bold text-slate-500 uppercase ml-1">Secondary Capacity</label>
              <input 
                type="number" 
                className="w-full px-4 py-3 rounded-xl bg-slate-50 border-none text-sm font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                placeholder={activeTenant?.slug === 'ferry' ? "15 Vehicles" : "Equipment Units"}
                value={newVessel.vehicleCapacity || ''}
                onChange={(e) => setNewVessel({...newVessel, vehicleCapacity: parseInt(e.target.value) || 0})}
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 mt-8">
            <Button variant="ghost" onClick={() => setIsAdding(false)} className="rounded-xl font-bold">Cancel</Button>
            <Button onClick={handleCreate} className="rounded-xl font-bold px-8">Confirm Registry Entry</Button>
          </div>
        </div>
      )}

      {/* Vessel List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center gap-4 text-slate-400 italic font-bold">
            <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin" />
            Checking Vessel Status...
          </div>
        ) : vessels.length === 0 ? (
          <div className="col-span-full py-20 bg-white rounded-[32px] border border-dashed border-slate-200 flex flex-col items-center justify-center gap-4">
             <Ship className="h-12 w-12 text-slate-200" />
             <p className="text-slate-400 font-bold italic">Fleet is currently empty.</p>
          </div>
        ) : (
          vessels.map((vessel) => (
            <div key={vessel.id} className="group bg-white p-8 rounded-[40px] border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 relative overflow-hidden">
               <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-100 transition-opacity">
                 <button 
                   onClick={() => handleDelete(vessel.id)}
                   className="h-10 w-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center hover:bg-rose-100 transition-colors"
                 >
                   <Trash2 className="h-4 w-4" />
                 </button>
               </div>

               <div className="flex items-start gap-6">
                 <div className="h-20 w-20 rounded-[28px] bg-slate-900 flex items-center justify-center text-white shadow-lg shadow-slate-200">
                    <Ship className="h-10 w-10" />
                 </div>
                 <div className="flex-1">
                   <div className="flex items-center gap-2 mb-1">
                     <h3 className="text-xl font-black text-slate-900 tracking-tight">{vessel.name}</h3>
                     <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                   </div>
                   <p className="text-[0.65rem] font-black text-slate-400 uppercase tracking-widest mb-6">REG: {vessel.id.slice(0, 8).toUpperCase()}</p>
                   
                   <div className="grid grid-cols-2 gap-4">
                     <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/50">
                        <div className="flex items-center gap-2 mb-1">
                          <Users className="h-3 w-3 text-blue-600" />
                          <span className="text-[0.6rem] font-bold text-slate-400 uppercase">Pax Limit</span>
                        </div>
                        <p className="text-lg font-black text-slate-800">{vessel.capacity}</p>
                     </div>
                     <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100/50">
                        <div className="flex items-center gap-2 mb-1">
                          <Truck className="h-3 w-3 text-purple-600" />
                          <span className="text-[0.6rem] font-bold text-slate-400 uppercase">{activeTenant?.slug === 'ferry' ? 'Vehicle Units' : 'Resource Units'}</span>
                        </div>
                        <p className="text-lg font-black text-slate-800">{vessel.vehicleCapacity}</p>
                     </div>
                   </div>
                 </div>
               </div>

               <div className="mt-8 pt-6 border-t border-slate-50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    <span className="text-[0.7rem] font-bold text-slate-500 italic uppercase">Service Ready</span>
                  </div>
                  <Button variant="ghost" size="sm" className="text-primary font-black text-[0.7rem] uppercase tracking-widest">
                    View Logs <History className="h-3 w-3 ml-2" />
                  </Button>
               </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
