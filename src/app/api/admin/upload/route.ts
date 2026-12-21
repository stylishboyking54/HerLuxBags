import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/adminAuth";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

// The one source of truth for what may be uploaded: the set guards the
// request, and the value decides the suffix written to storage. Deriving the
// extension from the filename instead would let a PNG named exploit.php be
// stored as .php in a public bucket. Supabase serves the declared content type,
// so the practical impact is low, but a mismatched suffix invites proxy and
// cache surprises and reads as a mistake to the next person.
const EXTENSION_BY_TYPE = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;

const ALLOWED_TYPES = new Set<string>(Object.keys(EXTENSION_BY_TYPE));
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const BUCKET = "product-images";

export async function POST(request: NextRequest) {
  const auth = await requireAdminApi(request);
  if (auth.response) return auth.response;

  try {
    const formData = await request.formData();
    const files = formData.getAll("files").filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: "No image files provided." }, { status: 400 });
    }

    // Ensure storage bucket exists
    const { data: buckets } = await supabaseAdmin.storage.listBuckets();
    if (!buckets?.some((b) => b.name === BUCKET)) {
      await supabaseAdmin.storage.createBucket(BUCKET, { public: true });
    }

    const uploaded: { url: string; path: string }[] = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        return NextResponse.json(
          { error: `Unsupported file type: ${file.type}. Use JPG, PNG, WebP, or AVIF.` },
          { status: 400 },
        );
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: `${file.name} exceeds the 5 MB limit.` },
          { status: 400 },
        );
      }

      // Reached only after the ALLOWED_TYPES guard above, so the lookup is
      // defined; the cast states that rather than re-defaulting to a guess.
      const ext = EXTENSION_BY_TYPE[file.type as keyof typeof EXTENSION_BY_TYPE];
      const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const objectPath = `products/${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadError } = await supabaseAdmin.storage
        .from(BUCKET)
        .upload(objectPath, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        return NextResponse.json({ error: uploadError.message }, { status: 500 });
      }

      const { data: publicUrlData } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(objectPath);
      uploaded.push({
        url: publicUrlData.publicUrl,
        path: objectPath,
      });
    }

    return NextResponse.json({ uploaded }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to upload image files." }, { status: 400 });
  }
}
