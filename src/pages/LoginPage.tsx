import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function LoginPage() {
  const [notice, setNotice] = useState(false);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(true);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-10">
      <div className="w-full max-w-sm space-y-5">
        <div className="text-center">
          <Link to="/" className="font-serif text-2xl font-semibold text-forest">
            Densan Farm
          </Link>
          <p className="mt-1 font-mono text-xs uppercase tracking-wider text-ink-subtle">
            Admin Portal Sign-In
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-medium text-ink-muted">
                Email Address
              </label>
              <Input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                placeholder="owner@densanfarm.com"
                className="mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-medium text-ink-muted">
                Password
              </label>
              <Input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="mt-1.5"
              />
            </div>

            <Button type="submit" className="w-full">
              Sign In
            </Button>

            {notice && (
              <p className="text-center text-xs text-ink-muted">
                Supabase Auth connects in Sprint 2 &amp; Sprint 4.
              </p>
            )}
          </form>
        </Card>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-forest"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Public Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
