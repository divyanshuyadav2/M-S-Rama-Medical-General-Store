import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { LoginForm } from "@/components/admin/LoginForm";
import { STORE_PROFILE } from "@/data/storeData";
import { isAdmin, isAdminConfigured } from "@/lib/auth";
import { getLastStockUpdate, isDbConfigured, listMedicines } from "@/lib/db";
import { formatStockUpdate } from "@/lib/formatDates";

export const metadata: Metadata = {
  title: `Admin | ${STORE_PROFILE.name}`,
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
        <AdminGate />
      </Suspense>
    </main>
  );
}

async function AdminGate() {
  // Reads the session cookie first, so nothing below is prerendered.
  const loggedIn = await isAdmin();

  if (!isAdminConfigured()) {
    return (
      <SetupNotice title="ADMIN_PASSWORD is not set">
        Add <code>ADMIN_PASSWORD</code> in Vercel → Project → Settings → Environment Variables, then redeploy. For
        local development, put it in <code>.env.local</code> and restart the dev server.
      </SetupNotice>
    );
  }

  if (!loggedIn) return <LoginForm storeName={STORE_PROFILE.name} />;

  if (!isDbConfigured()) {
    return (
      <SetupNotice title="No database connected">
        In Vercel → Project → Storage, create a Neon (Postgres) database (the free plan is enough) and connect it to
        this project. That sets <code>DATABASE_URL</code>. Then redeploy. Until then no medicines can be saved and the
        website shows no medicine list.
      </SetupNotice>
    );
  }

  const [items, lastUpdate] = await Promise.all([listMedicines(), getLastStockUpdate()]);
  return <AdminDashboard items={items} update={formatStockUpdate(lastUpdate)} />;
}

function SetupNotice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
      <h1 className="text-lg font-bold">{title}</h1>
      <p className="mt-2 leading-relaxed [&_code]:rounded [&_code]:bg-amber-100 [&_code]:px-1 [&_code]:font-mono">
        {children}
      </p>
    </div>
  );
}
