"use client";

import React, { useEffect, useRef, useState } from "react";
import Script from "next/script";

interface QrScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onScanFailure?: (error: string) => void;
  fps?: number;
  qrbox?: number;
  aspectRatio?: number;
  disableFlip?: boolean;
}

declare global {
  interface Window {
    Html5QrcodeScanner: any;
  }
}

export function QrScanner({
  onScanSuccess,
  onScanFailure,
  fps = 10,
  qrbox = 250,
  aspectRatio = 1.0,
  disableFlip = false,
}: QrScannerProps) {
  const scannerRef = useRef<any>(null);
  const [libLoaded, setLibLoaded] = useState(false);

  useEffect(() => {
    if (!libLoaded || !window.Html5QrcodeScanner) return;

    const config = {
      fps,
      qrbox,
      aspectRatio,
      disableFlip,
      rememberLastUsedCamera: true,
      supportedScanTypes: [0], // Html5QrcodeScanType.SCAN_TYPE_CAMERA
    };

    const scanner = new window.Html5QrcodeScanner("qr-reader", config, false);
    
    scanner.render(
      (decodedText: string) => {
        // scanner.clear(); // Optionally stop after success
        onScanSuccess(decodedText);
      },
      (error: string) => {
        if (onScanFailure) onScanFailure(error);
      }
    );

    scannerRef.current = scanner;

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch((e: any) => console.error("Failed to clear scanner", e));
      }
    };
  }, [libLoaded, onScanSuccess, onScanFailure, fps, qrbox, aspectRatio, disableFlip]);

  return (
    <>
      <Script
        src="https://unpkg.com/html5-qrcode"
        onLoad={() => setLibLoaded(true)}
        strategy="afterInteractive"
      />
      <div className="w-full max-w-[500px] mx-auto overflow-hidden rounded-3xl border-4 border-white/10 shadow-2xl bg-black">
        <div id="qr-reader" className="w-full" />
      </div>
      <style jsx global>{`
        #qr-reader {
          border: none !important;
        }
        #qr-reader__scan_region {
          background: #000;
        }
        #qr-reader__dashboard_section_csr button {
          background-color: #316df1 !important;
          color: white !important;
          border: none !important;
          padding: 10px 20px !important;
          border-radius: 12px !important;
          font-weight: 700 !important;
          font-size: 14px !important;
          margin-top: 20px !important;
          cursor: pointer !important;
          transition: all 0.2s !important;
        }
        #qr-reader__dashboard_section_csr button:hover {
          background-color: #2554c7 !important;
          transform: translateY(-1px) !important;
        }
        #qr-reader__header_message {
          display: none !important;
        }
        #qr-reader__camera_selection {
          padding: 8px !important;
          border-radius: 8px !important;
          border: 1px solid #e2e8f0 !important;
          background: white !important;
          font-size: 14px !important;
          margin: 10px 0 !important;
        }
      `}</style>
    </>
  );
}
