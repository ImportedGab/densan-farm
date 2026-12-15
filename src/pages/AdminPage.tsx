import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";

const TABS = [
  { id: "products", label: "Products" },
  { id: "inquiries", label: "Inquiries" },
  { id: "settings", label: "Settings" },
] as const;

type AdminTab = (typeof TABS)[number]["id"];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>("products");

  return (
    <div className="min-h-screen bg-cream text-ink">
      <header className="border-b border-stone-hairline bg-card">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="font-serif text-lg font-semibold text-forest">Densan Admin</span>
            <span className="rounded bg-sand px-2 py-0.5 font-mono text-[10px] uppercase text-ink-muted">
              Shell
            </span>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            View Site
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {/* Mobile-First Tab Bar */}
        <div
          className="grid grid-cols-3 gap-1 rounded-lg border border-stone-border bg-sand/60 p-1"
          role="tablist"
          aria-label="Admin sections"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md py-2 text-xs font-medium transition-colors cursor-pointer sm:text-sm ${
                  active
                    ? "bg-card text-forest shadow-xs"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <Card className="mt-6 border-dashed bg-card p-6 text-center sm:p-10">
          <p className="font-mono text-xs uppercase tracking-wider text-terracotta">
            {activeTab} Tab
          </p>
          <h1 className="mt-1 font-serif text-2xl font-medium text-ink">
            {activeTab === "products" && "Inventory & Stock Controls"}
            {activeTab === "inquiries" && "Buyer Reservations & Orders"}
            {activeTab === "settings" && "Farm Contact & Pickup Hours"}
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            Mobile-first admin controls, compressed photo uploads, and stock logs will be implemented in Sprint 4.
          </p>
        </Card>
      </main>
    </div>
  );
}
