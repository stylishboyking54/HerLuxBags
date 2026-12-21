import {
  InventoryManager,
  type InventoryMovementRow,
  type InventoryProductRow,
} from "@/components/admin/inventory-manager";
import { requireAdminPage } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  await requireAdminPage();

  const [productsRes, movementsRes] = await Promise.all([
    supabaseAdmin
      .from("products")
      .select("id, name, sku, category, price, stock_quantity, reserved_quantity, published")
      .order("stock_quantity", { ascending: true }),
    supabaseAdmin
      .from("inventory_movements")
      .select("id, product_id, quantity, movement_type, reason, created_at, products(name, sku)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <InventoryManager
      initialProducts={(productsRes.data ?? []) as InventoryProductRow[]}
      initialMovements={(movementsRes.data ?? []) as InventoryMovementRow[]}
    />
  );
}
