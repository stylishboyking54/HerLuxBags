import Link from "next/link";
import { requireAdminPage } from "@/lib/adminAuth";
import { formatPrice } from "@/lib/format";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await requireAdminPage();

  const { data: settings } = await supabaseAdmin
    .from("business_settings")
    .select("meta")
    .limit(1)
    .maybeSingle();

  const lowStockThreshold =
    Number((settings?.meta as { lowStockThreshold?: number } | null)?.lowStockThreshold ?? 5) || 5;

  const [
    totalProductsRes,
    availableProductsRes,
    soldOutProductsRes,
    pendingOrdersRes,
    completedOrdersRes,
    lowStockProductsRes,
    lowStockListRes,
    recentOrdersRes,
  ] = await Promise.all([
    supabaseAdmin.from("products").select("id", { count: "exact", head: true }),
    supabaseAdmin
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("published", true)
      .gt("stock_quantity", 0),
    supabaseAdmin
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("stock_quantity", 0),
    supabaseAdmin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    supabaseAdmin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("status", ["delivered", "completed"]),
    supabaseAdmin
      .from("products")
      .select("id", { count: "exact", head: true })
      .gt("stock_quantity", 0)
      .lte("stock_quantity", lowStockThreshold),
    supabaseAdmin
      .from("products")
      .select("id, name, sku, stock_quantity, price")
      .lte("stock_quantity", lowStockThreshold)
      .order("stock_quantity", { ascending: true })
      .limit(6),
    supabaseAdmin
      .from("orders")
      .select("id, order_reference, customer_name, total_amount, status, created_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const metrics = [
    { label: "Total Products", value: totalProductsRes.count ?? 0, href: "/admin/products" },
    { label: "Available Products", value: availableProductsRes.count ?? 0, href: "/admin/products?status=published" },
    { label: "Sold-out Products", value: soldOutProductsRes.count ?? 0, href: "/admin/products?status=sold_out" },
    { label: "Pending Orders", value: pendingOrdersRes.count ?? 0, href: "/admin/orders?status=pending" },
    { label: "Delivered Orders", value: completedOrdersRes.count ?? 0, href: "/admin/orders?status=delivered" },
    { label: "Low-stock Products", value: lowStockProductsRes.count ?? 0, href: "/admin/products?status=low_stock" },
  ];

  const lowStockItems = lowStockListRes.data ?? [];
  const recentOrders = recentOrdersRes.data ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-accent">
            Atelier Overview
          </p>
          <h1 className="font-serif text-3xl text-foreground">
            Welcome back, {session.admin.name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/products/new"
            className="rounded-full bg-primary text-primary-foreground px-5 py-2.5 font-sans text-xs font-medium tracking-[0.12em] uppercase hover:opacity-90"
          >
            + Add Product
          </Link>
          <Link
            href="/admin/orders"
            className="rounded-full border border-border bg-card px-5 py-2.5 font-sans text-xs font-medium tracking-[0.12em] uppercase hover:bg-muted"
          >
            Review Orders
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <Link
            key={metric.label}
            href={metric.href}
            className="rounded-xl border border-border bg-card p-5 hover:border-accent transition-colors space-y-2"
          >
            <p className="font-sans text-xs uppercase tracking-[0.14em] text-muted-foreground">
              {metric.label}
            </p>
            <p className="font-serif text-3xl text-foreground">{metric.value}</p>
          </Link>
        ))}
      </div>

      {/* Operational Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl text-foreground">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="font-sans text-xs font-medium text-accent underline underline-offset-4"
            >
              View all
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground py-6 text-center">
              No customer orders have been placed yet.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {recentOrders.map((order) => (
                <div key={order.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-sans text-sm font-medium text-foreground truncate">
                      {order.order_reference || order.id.slice(0, 8)} — {order.customer_name || "Customer"}
                    </p>
                    <p className="font-sans text-xs text-muted-foreground">
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="font-sans text-sm font-medium text-foreground">
                      {formatPrice(Number(order.total_amount))}
                    </p>
                    <span className="inline-block rounded-full bg-muted px-2.5 py-0.5 font-sans text-[10px] uppercase tracking-wider text-foreground">
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Low Stock Alerts */}
        <section className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl text-foreground">
              Low &amp; Out-of-Stock Alerts
            </h2>
            <Link
              href="/admin/inventory"
              className="font-sans text-xs font-medium text-accent underline underline-offset-4"
            >
              Manage stock
            </Link>
          </div>

          {lowStockItems.length === 0 ? (
            <p className="font-sans text-sm text-muted-foreground py-6 text-center">
              All products are comfortably stocked (above {lowStockThreshold} units).
            </p>
          ) : (
            <div className="divide-y divide-border">
              {lowStockItems.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/products/${item.id}`}
                      className="font-sans text-sm font-medium text-foreground hover:text-accent truncate block"
                    >
                      {item.name}
                    </Link>
                    <p className="font-sans text-xs text-muted-foreground">SKU: {item.sku}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 font-sans text-xs font-medium ${
                      item.stock_quantity === 0
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {item.stock_quantity === 0
                      ? "Sold out"
                      : `${item.stock_quantity} left`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
