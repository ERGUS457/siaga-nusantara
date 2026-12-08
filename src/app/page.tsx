import { getBmkgFeed } from "@/lib/bmkg";
import { getSql } from "@/lib/db";
import type {
  DisasterReport,
  EmergencyShelter,
  SafetyCheckin,
} from "@/lib/types";
import SiagaDashboard from "@/components/SiagaDashboard";

export const dynamic = "force-dynamic";

async function loadInitialDatabaseData() {
  try {
    const sql = getSql();
    const [reports, checkins, shelters] = await Promise.all([
      sql`SELECT * FROM disaster_reports ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT * FROM safety_checkins ORDER BY created_at DESC LIMIT 50`,
      sql`SELECT * FROM emergency_shelters ORDER BY province ASC, name ASC`,
    ]);
    return {
      reports: reports as unknown as DisasterReport[],
      checkins: checkins as unknown as SafetyCheckin[],
      shelters: shelters as unknown as EmergencyShelter[],
    };
  } catch {
    return {
      reports: [] as DisasterReport[],
      checkins: [] as SafetyCheckin[],
      shelters: [] as EmergencyShelter[],
    };
  }
}

export default async function HomePage() {
  const [feed, dbData] = await Promise.all([
    getBmkgFeed(),
    loadInitialDatabaseData(),
  ]);

  return (
    <SiagaDashboard
      initialFeed={feed}
      initialReports={dbData.reports}
      initialCheckins={dbData.checkins}
      initialShelters={dbData.shelters}
    />
  );
}
