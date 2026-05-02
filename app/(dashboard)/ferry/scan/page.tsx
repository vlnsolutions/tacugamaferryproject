"use client";

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { 
  QrCode, 
  Scan, 
  CheckCircle2, 
  XCircle, 
  Info,
  History,
  ShieldCheck,
  User,
  Ticket as TicketIcon,
  ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTenant } from '@/hooks/use-tenant';
import { toast } from 'sonner';

import { QrScanner } from '@/components/scanner/qr-scanner';

export default function FerryScanTicketPage() {
  const { activeTenant } = useTenant();
  const [ticketId, setTicketId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanned, setLastScanned] = useState<any>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [showScanner, setShowScanner] = useState(false);

  useEffect(() => {
    loadHistory();
  }, [activeTenant]);

  const loadHistory = async () => {
    try {
      const response = await fetch('/api/audit-logs');
      const data = await response.json();
      if (data.ok) {
        setHistory(data.auditLogs.filter((l: any) => l.action === 'validate').slice(0, 5));
      }
    } catch (e) {
      console.error("Failed to load scan history");
    }
  };

  const handleScan = async (id: string) => {
    if (!id) return;
    
    let ticketNumber = id;
    if (id.startsWith('TICKET:')) {
      const parts = id.split(':');
      ticketNumber = parts[1];
    }

    setIsScanning(true);
    try {
      const response = await fetch('/api/tickets/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Tenant-Id': activeTenant?.id || 'ferry'
        },
        body: JSON.stringify({ ticketNumber })
      });

      const data = await response.json();

      if (data.ok) {
        setLastScanned(data.ticket);
        setScanError(null);
        toast.success("Ticket Validated!");
        setTicketId('');
        loadHistory();
        setShowScanner(false);
      } else {
        setScanError(data.error);
        setLastScanned(null);
        toast.error(data.error);
      }
    } catch (error) {
      toast.error("Network error during validation");
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-700">
      <PageHeader
        title="Ferry Boarding Control"
        description="Scan and authorize Great Scarcies Ferry boarding passes in real-time."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Scanner Panel */}
        <div className="space-y-6">
          {!showScanner ? (
            <div 
              onClick={() => setShowScanner(true)}
              className={cn(
                "aspect-square rounded-[48px] bg-[#090e1a] flex flex-col items-center justify-center relative overflow-hidden border-4 border-white/5 transition-all duration-500 shadow-2xl cursor-pointer group hover:border-primary/50",
              )}
            >
              <div className="z-10 flex flex-col items-center gap-6 text-center px-12">
                <div className="h-24 w-24 rounded-[32px] bg-white/5 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Scan className="h-12 w-12 text-white/20 group-hover:text-primary transition-colors" />
                </div>
                <div className="space-y-2">
                  <p className="text-xl font-black text-white">Initialize Scanner</p>
                  <p className="text-sm text-slate-500 font-medium text-balance">Tap to activate the optical validation camera and begin boarding authorization.</p>
                </div>
              </div>

              {/* Corner Brackets */}
              <div className="absolute top-12 left-12 h-12 w-12 border-t-4 border-l-4 border-white/10 rounded-tl-2xl group-hover:border-primary/30 transition-colors" />
              <div className="absolute top-12 right-12 h-12 w-12 border-t-4 border-r-4 border-white/10 rounded-tr-2xl group-hover:border-primary/30 transition-colors" />
              <div className="absolute bottom-12 left-12 h-12 w-12 border-b-4 border-l-4 border-white/10 rounded-bl-2xl group-hover:border-primary/30 transition-colors" />
              <div className="absolute bottom-12 right-12 h-12 w-12 border-b-4 border-r-4 border-white/10 rounded-br-2xl group-hover:border-primary/30 transition-colors" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <QrScanner 
                  onScanSuccess={handleScan}
                  onScanFailure={(err) => {}}
                />
                <Button 
                  variant="secondary"
                  className="absolute top-4 right-4 rounded-full h-8 w-8 p-0 bg-white/10 hover:bg-white/20 text-white border-none"
                  onClick={() => setShowScanner(false)}
                >
                  <XCircle className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-2xl text-blue-700">
                <Info className="h-4 w-4 shrink-0" />
                <p className="text-[0.7rem] font-bold">Ensure the QR code is well-lit and centered within the scanning frame.</p>
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm space-y-4">
            <label className="text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Security Override / Manual Entry</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <QrCode className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="ID (e.g. TKT-FER-8892 or SAL-001)..."
                  className="w-full pl-11 pr-4 py-3 rounded-xl border-slate-100 bg-slate-50/50 text-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none font-mono uppercase"
                  value={ticketId}
                  onChange={(e) => setTicketId(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleScan(ticketId)}
                />
              </div>
              <Button 
                onClick={() => handleScan(ticketId)}
                disabled={!ticketId || isScanning}
                className="rounded-xl font-bold px-6"
              >
                Validate
              </Button>
            </div>
          </div>
        </div>

        {/* Results & History */}
        <div className="space-y-6">
          <div className={cn(
            "p-8 rounded-[48px] border-2 transition-all duration-500 min-h-[320px] flex flex-col justify-center",
            lastScanned 
              ? "bg-white border-green-500 shadow-xl shadow-green-500/10" 
              : scanError
                ? "bg-rose-50 border-rose-200"
                : "bg-slate-50 border-dashed border-slate-200"
          )}>
            {scanError && !lastScanned && (
               <div className="text-center space-y-4 animate-in shake duration-500">
                  <div className="h-16 w-16 bg-rose-100 rounded-3xl flex items-center justify-center mx-auto text-rose-600">
                    <XCircle className="h-8 w-8" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-black text-rose-900 leading-tight">{scanError}</p>
                    <div className="px-4 py-2 bg-rose-100/50 rounded-xl border border-rose-200/50">
                      <p className="text-[0.7rem] text-rose-700 font-bold uppercase tracking-tight mb-1">Operational Hint</p>
                      <p className="text-[0.75rem] text-rose-600 font-medium leading-relaxed">
                        {scanError?.toLowerCase().includes("not available") 
                          ? "Please verify the ID on the customer's receipt matches the format (e.g. SAL-001 or TKT-...). Also ensure the manifest has been synced."
                          : "This ticket may be expired, already used, or from a different route. Please audit the recent activity log."}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" className="rounded-xl border-rose-200 text-rose-700 hover:bg-rose-100" onClick={() => setScanError(null)}>Dismiss</Button>
               </div>
            )}

            {!lastScanned && !scanError && (
              <div className="text-center space-y-4">
                <div className="h-16 w-16 bg-white rounded-3xl flex items-center justify-center mx-auto text-slate-200 shadow-sm">
                  <Info className="h-8 w-8" />
                </div>
                <p className="text-sm font-bold text-slate-400">Scan a ticket to view details</p>
              </div>
            )}

            {lastScanned && (
              <div className="space-y-6 animate-in zoom-in-95 duration-300">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-green-50 text-green-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-xs font-black uppercase tracking-wider">Pass Allowed</span>
                  </div>
                  <span className="text-[0.7rem] font-bold text-slate-400">{lastScanned.timestamp}</span>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-1 text-center py-4 bg-slate-50 rounded-3xl border border-slate-100">
                    <p className="text-[0.7rem] font-black uppercase tracking-widest text-slate-400">Passenger Identity</p>
                    <p className="text-2xl font-black text-slate-900">{lastScanned.customer_name}</p>
                    <p className="text-[0.65rem] font-bold text-primary uppercase font-mono">{lastScanned.ticket_number}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1 p-4 rounded-2xl bg-slate-50/50">
                      <p className="text-[0.6rem] font-black uppercase text-slate-400">Route / Slot</p>
                      <p className="text-sm font-black text-slate-700 truncate">{lastScanned.origin} → {lastScanned.destination}</p>
                    </div>
                    <div className="space-y-1 p-4 rounded-2xl bg-slate-50/50">
                      <p className="text-[0.6rem] font-black uppercase text-slate-400">Vessel / Tour</p>
                      <p className="text-sm font-black text-slate-700 truncate">{lastScanned.vessel_name || 'Assigned Vessel'}</p>
                    </div>
                  </div>
                </div>

                <Button variant="outline" className="w-full rounded-2xl font-bold py-6 group bg-green-600 text-white border-none hover:bg-green-700 transition-colors">
                  Boarding Authorized <CheckCircle2 className="ml-2 h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Recent History */}
          <div className="bg-white p-8 rounded-[48px] border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <History className="h-4 w-4" /> Recent Activity
              </h3>
              <button className="text-[0.7rem] font-bold text-blue-600 hover:underline">View All</button>
            </div>

            <div className="space-y-4">
              {history.length === 0 ? (
                <div className="p-12 text-center text-slate-300 italic text-xs">No recent scans logged</div>
              ) : history.map((log, i) => (
                <div key={log.id} className="flex items-center gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                  <div className="h-10 w-10 rounded-xl bg-green-50 flex items-center justify-center text-green-600">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{log.details?.customer || 'Guest'}</p>
                    <p className="text-[0.7rem] text-slate-500 font-mono">{log.details?.ticketNumber} • {new Date(log.createdAt).toLocaleTimeString()}</p>
                  </div>
                  <div className="text-[0.6rem] font-black text-green-600 bg-green-50 px-2 py-0.5 rounded-full uppercase tracking-tighter">Approved</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
