import { SettingsForm } from "@/components/admin/settings-form";
import { requireAdminPage } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireAdminPage();

  const { data } = await supabaseAdmin
    .from("business_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  const meta = (data?.meta ?? {}) as Record<string, unknown>;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
          Store Configuration
        </p>
        <h1 className="font-serif text-3xl text-foreground">Business Settings</h1>
      </div>

      <SettingsForm
        initial={{
          site_name: data?.site_name ?? "HerLuxBags",
          tagline: data?.tagline ?? "Accra • Ghana",
          address: data?.address ?? "East Legon, Accra",
          phone: data?.phone ?? "+233 55 758 2114",
          email: data?.email ?? "concierge@herluxbags.com",
          currency: data?.currency ?? "GHS",
          whatsappNumber: String(meta.whatsappNumber ?? "233557582114"),
          boutiqueHours: String(meta.boutiqueHours ?? "Tue – Sat, 10am – 7pm"),
          standardDeliveryFee: Number(meta.standardDeliveryFee ?? 50),
          expressDeliveryFee: Number(meta.expressDeliveryFee ?? 100),
          freeDeliveryThreshold: Number(meta.freeDeliveryThreshold ?? 1500),
          lowStockThreshold: Number(meta.lowStockThreshold ?? 5),
        }}
      />
    </div>
  );
}
