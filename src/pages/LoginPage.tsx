import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  getCurrentStaffSession,
  isDemoAuthMode,
  signInWithPassword,
} from "@/services/authService";

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(
    isDemoAuthMode ? "owner@densanfarm.com" : ""
  );
  const [password, setPassword] = useState(isDemoAuthMode ? "demo1234" : "");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getCurrentStaffSession().then((session) => {
      if (active && session) {
        navigate("/admin", { replace: true });
      }
    });
    return () => {
      active = false;
    };
  }, [navigate]);

  async function performSignIn(targetEmail: string, targetPassword: string) {
    setErrorMsg(null);
    setLoading(true);
    try {
      await signInWithPassword(targetEmail, targetPassword);
      navigate("/admin", { replace: true });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not sign in. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    void performSignIn(email, password);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cream px-4 py-10">
      <div className="w-full max-w-sm space-y-5">
        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-3"
          >
            <span className="font-serif text-2xl font-semibold text-forest">
              Densan Farm
            </span>
            <span aria-hidden="true" className="h-7 w-px bg-stone-border" />
            <picture>
              <source srcSet="/densan-emblem.webp" type="image/webp" />
              <img
                src="/densan-emblem.png"
                alt="Densan Farm emblem"
                decoding="async"
                className="h-11 w-auto object-contain"
              />
            </picture>
          </Link>
          <p className="mt-2 font-mono text-xs uppercase tracking-wider text-ink-subtle">
            Admin Portal Sign-In
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium text-ink-muted"
              >
                Email Address
              </label>
              <Input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@densanfarm.com"
                className="mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-ink-muted"
              >
                Password
              </label>
              <Input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5"
              />
            </div>

            {errorMsg && (
              <p className="text-xs font-medium text-[#A8531B]" role="alert">
                {errorMsg}
              </p>
            )}

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Signing in..." : "Sign In"}
            </Button>

            {isDemoAuthMode && (
              <div className="border-t border-stone-hairline pt-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={loading}
                  onClick={() =>
                    void performSignIn("owner@densanfarm.com", "demo1234")
                  }
                  className="w-full"
                >
                  <Zap className="h-4 w-4 text-terracotta" />
                  1-Tap Demo Owner Sign-In
                </Button>
                <p className="mt-2 text-center text-[11px] text-ink-subtle">
                  Local demo mode active — edits save to your browser and reflect immediately on the public site.
                </p>
              </div>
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
