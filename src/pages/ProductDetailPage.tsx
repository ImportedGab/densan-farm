import { Link, useParams } from "react-router-dom";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 md:py-14">
      <Link
        to="/livestock"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Catalog
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] overflow-hidden rounded-lg border border-stone-border bg-gradient-to-br from-[#EAE3D5] to-[#DDD3C0] flex items-center justify-center">
            <span className="font-mono text-xs uppercase tracking-widest text-ink-subtle">
              Product Gallery · {id ?? "Preview"}
            </span>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-ink-subtle">
              SKU / ID: {id ?? "DF-C01"}
            </span>
            <Badge variant="available">Available</Badge>
          </div>

          <h1 className="font-serif text-3xl font-medium text-ink">
            Product Detail Shell
          </h1>

          <p className="text-sm leading-relaxed text-ink-muted">
            Dedicated shareable page for photo gallery, breed/cut specifications, vaccination or cold-chain handling notes, and pre-filled reservation inquiry.
          </p>

          <Card className="p-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="font-mono text-[10px] uppercase text-ink-subtle">Category</p>
                <p className="mt-0.5 font-mono text-xs font-medium text-ink">—</p>
              </div>
              <div className="border-x border-stone-hairline">
                <p className="font-mono text-[10px] uppercase text-ink-subtle">Weight / Unit</p>
                <p className="mt-0.5 font-mono text-xs font-medium text-ink">—</p>
              </div>
              <div>
                <p className="font-mono text-[10px] uppercase text-ink-subtle">Handling</p>
                <p className="mt-0.5 font-mono text-xs font-medium text-ink">—</p>
              </div>
            </div>
          </Card>

          <div className="flex flex-wrap gap-3 pt-1">
            <a href="/#contact" className={buttonVariants({ size: "lg" })}>
              Reserve / Inquire
            </a>
            <a
              href="https://m.me/"
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <MessageCircle className="h-4 w-4" />
              Message on Messenger
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
