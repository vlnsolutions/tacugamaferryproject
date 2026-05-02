"use client";

import { useMemo, useRef } from "react";
import { appConfig } from "@/lib/env";
import type { SaleRecord } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ReceiptView({ sale, className }: { sale: SaleRecord; className?: string }) {
  const taxable = useMemo(() => sale.total / 1.15, [sale.total]);
  const gst = useMemo(() => sale.total - taxable, [sale.total]);

  const imsSignature = sale.signature || "IMS-PENDING-SIGNATURE";

  const printRef = useRef<HTMLDivElement>(null);

  if (!sale) return null;

  function handlePrint() {
    const printContent = printRef.current;
    if (!printContent) return;

    // Use an iframe for printing to avoid popup blockers and CORS issues with new windows
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.width = '0px';
    iframe.style.height = '0px';
    iframe.style.border = 'none';
    iframe.style.top = '-1000px';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(`
      <html>
        <head>
          <title>Receipt - ${sale.saleNumber}</title>
          <style>
             @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
             @page {
                size: auto;
                margin: 0mm !important;
             }
             html, body {
                margin: 0 !important;
                padding: 0 !important;
                background: white !important;
                -webkit-print-color-adjust: exact;
                width: 100%;
                overflow: visible !important;
             }
             body { 
               font-family: 'Plus Jakarta Sans', sans-serif; 
               display: flex;
               justify-content: center;
               padding-top: 10mm;
               padding-bottom: 25mm;
             }
             .receipt-container {
               width: 360px;
               margin: 0 auto;
               page-break-inside: avoid !important;
             }
             * {
                page-break-after: avoid !important;
                page-break-before: avoid !important;
             }
             img { max-width: 100%; height: auto; display: block; }
             @import url('https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css');
          </style>
          <script src="https://cdn.tailwindcss.com"></script>
        </head>
        <body>
          <div class="receipt-container">
            ${printContent.innerHTML}
          </div>
          <script>
            window.onload = function() {
              const imgs = document.getElementsByTagName('img');
              let loaded = 0;
              const finish = () => {
                 setTimeout(() => {
                    window.focus();
                    window.print();
                    setTimeout(() => {
                        window.parent.document.body.removeChild(window.frameElement);
                    }, 500);
                 }, 500);
              };
              if (imgs.length === 0) {
                 finish();
              } else {
                 for (let i = 0; i < imgs.length; i++) {
                    if (imgs[i].complete) {
                        loaded++;
                        if (loaded === imgs.length) finish();
                    } else {
                        imgs[i].onload = () => { loaded++; if (loaded === imgs.length) finish(); };
                        imgs[i].onerror = () => { loaded++; if (loaded === imgs.length) finish(); };
                    }
                 }
              }
            };
          </script>
        </body>
      </html>
    `);
    doc.close();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end pr-2 no-print">
          <Button 
            size="sm" 
            variant="default" 
            onClick={handlePrint} 
            className="h-9 gap-2 px-4 shadow-lg hover:scale-105 transition-all bg-blue-700 text-white hover:bg-blue-800 font-bold rounded-lg"
          >
               <Printer className="h-4 w-4" />
               Download / Print Receipt
          </Button>
      </div>

      <div 
        ref={printRef}
        className={cn(
            "mx-auto flex w-full max-w-[360px] flex-col bg-white p-6 font-sans text-[11px] leading-tight text-black shadow-none border border-dashed border-gray-400 print:border-none",
            className
        )}
      >
        {/* Top Section with Centered Logo */}
        <div className="mb-8 flex flex-col items-center">
            {/* NRA Logo - Extreme size as requested */}
            <div className="mb-8 h-44 w-full flex justify-center overflow-visible">
                <img 
                    src="/images/NRA.png" 
                    alt="NRA Logo" 
                    className="h-full w-auto max-w-[90%] object-contain"
                />
            </div>
            
            <div className="flex flex-col items-center text-center uppercase font-bold">
                <div className="text-[17px] leading-none mb-1.5 font-black tracking-tight">{appConfig.companyName}</div>
                <div className="px-2">
                    <div className="text-[10px] normal-case leading-tight font-medium opacity-90">{appConfig.nraAddress}</div>
                    <div className="text-[10px] normal-case leading-tight font-medium opacity-90">Freetown</div>
                </div>
            </div>
        </div>

        {/* Info Table */}
        <div className="mb-4 w-full">
            <div className="grid grid-cols-[110px_1fr] border-b border-black pb-1 gap-y-0.5">
                <span className="font-bold">TIN:</span>
                <span className="text-right font-bold">{appConfig.nraTin}</span>
                
                <span className="font-bold">Seller:</span>
                <span className="text-right uppercase">{sale.soldBy || "JSMS OPERATOR"}</span>
                
                <span className="font-bold">ISN:</span>
                <span className="text-right">{appConfig.nraIsn}</span>
                
                <span className="font-bold">Buyer&apos;s TIN:</span>
                <span className="text-right">1090326-0</span>
                

                
                <span className="font-bold">Address:</span>
                <span className="text-right truncate opacity-80">4 white Tank Rokel Waterloo West</span>
                
                <span className="font-bold">City:</span>
                <span className="text-right">Freetown</span>
                
                <span className="font-bold">Phone:</span>
                <span className="text-right">33004151</span>

                <span className="font-bold border-t border-black mt-1 pt-0.5 uppercase">Date:</span>
                <span className="text-right border-t border-black mt-1 pt-0.5">{new Date(sale.soldAt).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}</span>
                
                <span className="font-bold border-b border-black pb-0.5 uppercase">Time:</span>
                <span className="text-right border-b border-black pb-0.5 font-extrabold">{new Date(sale.soldAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            </div>
        </div>

        {/* GST Divider */}
        <div className="mb-3 w-full text-center py-2.5 border-y-2 border-black font-black uppercase tracking-[0.2em] text-[16px]">
             NRA RECEIPT
        </div>
        
        <div className="mb-4 w-full text-center font-extrabold text-[12px]">
             ---- Nº. {sale.saleNumber} ----
        </div>

        {/* Product Table Headers */}
        <div className="mb-1 grid grid-cols-[30px_1fr_40px_70px_70px] border-b border-black pb-1 font-bold text-[9px] uppercase">
            <span>SN.</span>
            <span>Product Name</span>
            <span className="text-center">Qty</span>
            <span className="text-right">Rate</span>
            <span className="text-right">Amount</span>
        </div>

        {/* Items */}
        <div className="mb-4 w-full divide-y divide-gray-100">
            {(sale.itemsList && sale.itemsList.length > 0) ? (
                sale.itemsList.map((item, index) => (
                    <div key={index} className="grid grid-cols-[30px_1fr_40px_70px_70px] py-1 font-medium text-[10px] items-start">
                        <span className="pt-0.5">{index + 1}</span>
                        <span className="uppercase font-bold tracking-tighter break-words pt-0.5 pr-1">{item.productName}</span>
                        <span className="text-center pt-0.5">{item.quantity}</span>
                        <span className="text-right pt-0.5">{item.unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                        <span className="text-right font-bold pt-0.5">{item.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    </div>
                ))
            ) : (
                <div className="grid grid-cols-[30px_1fr_40px_70px_70px] py-1 font-medium text-[10px] items-start">
                    <span className="pt-0.5">1</span>
                    <span className="uppercase font-bold tracking-tighter break-words pt-0.5 pr-1">{sale.productName || "Product Name"}</span>
                    <span className="text-center pt-0.5">{sale.quantity}</span>
                    <span className="text-right pt-0.5">{sale.unitPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                    <span className="text-right font-bold pt-0.5">{sale.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
            )}
        </div>

        {/* Summary Section */}
        <div className="mb-4 w-full space-y-1 py-1 border-t border-black">
             <div className="flex justify-between font-medium">
                  <span>Taxable [B] 15%</span>
                  <span className="font-bold">*{taxable.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
             </div>
             <div className="flex justify-between font-bold underline decoration-black underline-offset-2">
                  <span>GST [B] 15%</span>
                  <span className="font-bold">*{gst.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
             </div>
             <div className="flex justify-between font-extrabold pt-2 mt-1 uppercase text-[12px] border-t border-black">
                  <span>TOTAL AMOUNT</span>
                  <span className="font-extrabold">*{sale.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
             </div>
             <div className="flex justify-between font-bold pt-1 mb-2">
                  <span>CASH</span>
                  <span className="font-bold">*{sale.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
             </div>
        </div>

        {/* Fiscal Footer Metadata */}
        <div className="mb-4 flex flex-col items-center w-full">
             <div className="mb-0.5 text-[10px] font-bold uppercase tracking-tight">IMS Signature</div>
             <div className="text-[8.5px] font-extrabold tracking-[-0.01em] border-b border-black pb-1 mb-3 w-full text-center">
                {imsSignature}
             </div>
             
             <div className="flex justify-between w-full border-b border-gray-300 pb-0.5 mb-1.5">
                  <span className="font-bold uppercase">MRC:</span>
                  <span className="font-extrabold">{appConfig.nraMrc}</span>
             </div>
             <div className="flex justify-between w-full border-b border-gray-300 pb-0.5 mb-1.5">
                  <span className="font-bold uppercase">Counters:</span>
                  <span className="font-extrabold">*814 / 927 NS</span>
             </div>
             <div className="flex justify-between w-full">
                  <span className="font-bold uppercase">Time:</span>
                  <span className="font-extrabold">{new Date(sale.soldAt).toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
             </div>
        </div>

        {/* Individual Tickets Section (if any) */}
        {sale.issuedTickets && sale.issuedTickets.length > 0 && (
          <div className="mt-8 pt-6 border-t-2 border-dashed border-gray-300 w-full space-y-8">
            <div className="text-center font-black text-[14px] uppercase tracking-wider mb-4">
               Issued Tickets
            </div>
            {sale.issuedTickets.map((ticket, idx) => (
              <div key={ticket.id} className="flex flex-col items-center p-4 border border-black rounded-lg bg-slate-50/30">
                 <div className="text-[10px] font-bold uppercase text-gray-500 mb-1">Ticket {idx + 1} of {sale.issuedTickets?.length}</div>
                 <div className="text-[12px] font-black mb-4 tracking-widest">{ticket.ticketNumber}</div>
                 <div className="h-32 w-32 bg-white p-2 border border-black mb-4">
                    <img 
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(ticket.qrCode)}`} 
                      alt={`QR Code for ${ticket.ticketNumber}`} 
                      className="h-full w-full grayscale" 
                    />
                 </div>
                 <div className="text-[9px] font-bold text-center text-gray-400 uppercase">
                    Scan for Boarding &bull; Valid for 24h
                 </div>
              </div>
            ))}
          </div>
        )}

        {/* Message */}
        <div className="mt-8 flex flex-col items-center w-full">
             <div className="text-center font-bold tracking-[0.2em] uppercase leading-tight px-1 text-[11px] border-y border-black py-2 w-full">
                  THANK YOU AND SEE YOU SOON
             </div>
        </div>
      </div>
    </div>
  );
}

