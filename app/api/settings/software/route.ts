import { NextResponse } from "next/server";
import { getSystemSetting, saveSystemSetting } from "@/lib/server/ticketing-service";

export async function GET() {
  try {
    const settings = await getSystemSetting("software_settings");
    return NextResponse.json({ ok: true, settings: settings || {} });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    await saveSystemSetting("software_settings", body);
    return NextResponse.json({ ok: true, settings: body });
  } catch (error: any) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
}

