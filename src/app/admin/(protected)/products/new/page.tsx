import { ProductForm } from "@/components/admin/product-form";
import { requireAdminPage } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export default async function NewProductPage() {
  await requireAdminPage();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
          Catalog Management
        </p>
        <h1 className="font-serif text-3xl text-foreground">Add New Piece</h1>
      </div>

      <ProductForm mode="create" />
    </div>
  );
}
