import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export async function GET() {
  const host = process.env.SMTP_HOST || "mail.vlnsolutions.com";
  const port = Number(process.env.SMTP_PORT) || 465;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  
  const config = {
      host,
      port,
      secure: process.env.SMTP_SECURE === "true" || port === 465,
      auth: { user, pass },
      tls: { rejectUnauthorized: false }
  };

  try {
    const transporter = nodemailer.createTransport(config);
    
    // Verify connection
    await transporter.verify();
    
    // Attempt sending test email
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || user,
      to: user, // Send to self
      subject: "SMTP Connection Test — Successful!",
      text: "If you see this, your SMTP configuration is correct.",
      html: "<h1>SMTP Connection Test Successful!</h1><p>Your mail server is properly connected to the inventory system.</p>"
    });

    return NextResponse.json({ 
      ok: true, 
      message: "SMTP Connection Verified and Test Email Sent!", 
      config: { ...config, pass: "********" },
      response: info.response 
    });
  } catch (error: any) {
    console.error("DEBUG EMAIL ERROR:", error);
    return NextResponse.json({ 
      ok: false, 
      message: "SMTP Connection Failed", 
      error: error?.message || "Unknown error",
      code: error?.code,
      stack: error?.stack,
      config: { ...config, pass: "********" }
    });
  }
}

