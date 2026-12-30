import { Container } from "@/components/ui/container";

/**
 * Root loading state.
 *
 * Every storefront page awaits the catalog query in `src/lib/catalog.ts`, so a
 * visitor's first paint is gated on a database round trip. Without a Suspense
 * boundary here, Next has nothing to stream and holds the whole response until
 * the query resolves — a blank tab on a slow connection.
 *
 * The boundary also matters for errors: `src/app/error.tsx` is the fallback for
 * this Suspense tree, and a thrown CatalogUnavailableError during server render
 * can only be caught by a boundary that already exists. Without one, Next falls
 * back to its bare error shell instead of the branded page, which is the
 * difference between "we'll be right back" and a broken-looking store.
 *
 * Deliberately a quiet skeleton rather than a spinner: the shapes below match
 * the product grid they stand in for, so the swap does not move the page.
 */
export default function Loading() {
  return (
    <div className="min-h-screen bg-background">
      <Container className="py-10 lg:py-12">
        <div className="animate-pulse space-y-3">
          <div className="h-3 w-24 rounded-full bg-muted" />
          <div className="h-8 w-56 rounded bg-muted" />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 lg:gap-4 mt-8">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="animate-pulse space-y-3">
              <div className="aspect-[3/4] rounded-lg bg-muted" />
              <div className="h-3 w-3/4 rounded-full bg-muted" />
              <div className="h-3 w-1/3 rounded-full bg-muted" />
            </div>
          ))}
        </div>
      </Container>
    </div>
  );
}
