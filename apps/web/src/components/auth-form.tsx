import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [shakeKey, setShakeKey] = useState(0);
  const signup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setState("busy");
    try {
      if (signup) await api.signup(name.trim(), email.trim(), password);
      else await api.login(email.trim(), password);
      setState("done"); // button morphs to a tick, then we move
      setTimeout(() => navigate({ to: "/" }), 550);
    } catch (err) {
      setState("idle");
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setShakeKey((k) => k + 1);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="slide-in w-full max-w-[400px]">
        <div className="mb-6 flex items-center gap-3">
          <div
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-[10px] bg-primary text-sm font-extrabold text-primary-foreground"
          >
            CM
          </div>
          <div>
            <p className="text-[15px] font-bold leading-tight">CodeMentor AI</p>
            <p className="text-[13px] text-muted-foreground">Learn a codebase, with citations.</p>
          </div>
        </div>
        <Card key={shakeKey} className={shakeKey ? "shake p-6" : "p-6"}>
          <h1 className="text-xl font-bold tracking-tight">
            {signup ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mb-5 mt-1 text-sm text-muted-foreground">
            {signup
              ? "Free plan included. No card, no key to bring."
              : "Sign in to keep learning your repositories."}
          </p>
          <form onSubmit={submit} className="grid gap-4" noValidate={false}>
            {error && <Alert>{error}</Alert>}
            {signup && (
              <div className="grid gap-1.5">
                <Label htmlFor="name">Display name</Label>
                <Input
                  id="name"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={120}
                />
              </div>
            )}
            <div className="grid gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!error}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={show ? "text" : "password"}
                  autoComplete={signup ? "new-password" : "current-password"}
                  required
                  minLength={8}
                  placeholder={signup ? "At least 8 characters" : "Your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-11"
                  aria-invalid={!!error}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1 grid size-9 cursor-pointer place-items-center rounded-md text-muted-foreground hover:bg-raised hover:text-foreground"
                >
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" size="lg" disabled={state !== "idle"} className="w-full">
              {state === "busy" && <LoaderCircle className="animate-spin" aria-hidden="true" />}
              {state === "done" && <Check aria-hidden="true" />}
              {state === "done"
                ? signup
                  ? "Account created"
                  : "Signed in"
                : signup
                  ? "Create account"
                  : "Sign in"}
            </Button>
          </form>
          <p className="mt-5 text-center text-sm text-muted-foreground">
            {signup ? "Already have an account? " : "New to CodeMentor? "}
            <Link
              to={signup ? "/login" : "/signup"}
              className="font-semibold text-primary underline-offset-4 hover:underline"
            >
              {signup ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </Card>
        <p className="mt-4 text-center font-mono text-xs text-faint">
          Every answer cited, or refused plainly.
        </p>
      </div>
    </main>
  );
}
