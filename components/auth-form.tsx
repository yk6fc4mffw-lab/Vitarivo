"use client";
import * as React from "react"; import Link from "next/link"; import { useRouter } from "next/navigation"; import { signIn } from "next-auth/react"; import { Button, Card, Field, Input, Logo, useToast } from "@/components/ui";
export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter(); const { toast } = useToast(); const [loading, setLoading] = React.useState(false);
  async function logIn(email: string, password: string) {
    const res = await signIn("credentials", { email: email.trim().toLowerCase(), password, redirect: false, callbackUrl: "/dashboard" });
    if (res?.error || res?.ok === false) throw new Error("Invalid login. Click Use demo login or check your email and password.");
    toast("Welcome to Vitarivo");
    router.push("/dashboard");
    router.refresh();
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));
    const name = String(formData.get("name") ?? "");
    try {
      if (mode === "signup") {
        const r = await fetch("/api/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, password }) });
        if (!r.ok) throw new Error((await r.json()).error ?? "Sign up failed");
      }
      await logIn(email, password);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Auth failed", "error");
    } finally {
      setLoading(false);
    }
  }
  async function demoLogin() {
    setLoading(true);
    try {
      await logIn("demo@vitarivo.com", "vitarivo123");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Demo login failed. Run npm run seed.", "error");
    } finally {
      setLoading(false);
    }
  }
  return <Card className="mx-auto w-full max-w-md p-6"><Logo /><h1 className="mt-6 text-2xl font-black">{mode === "login" ? "Log in" : "Create account"}</h1><form onSubmit={submit} className="mt-5 grid gap-4">{mode === "signup" && <Field label="Name"><Input name="name" required /></Field>}<Field label="Email"><Input name="email" type="email" required /></Field><Field label="Password"><Input name="password" type="password" minLength={mode === "signup" ? 8 : 1} required /></Field><Button disabled={loading}>{loading ? "Working..." : mode === "login" ? "Log in" : "Sign up"}</Button></form>{mode === "login" && <Button type="button" variant="secondary" className="mt-3 w-full" disabled={loading} onClick={demoLogin}>Use demo login</Button>}<p className="mt-4 text-sm text-muted-foreground">{mode === "login" ? "New here?" : "Already tracking?"} <Link className="font-bold text-foreground" href={mode === "login" ? "/signup" : "/login"}>{mode === "login" ? "Sign up" : "Log in"}</Link></p>{mode === "login" && <p className="mt-3 rounded-xl bg-muted p-3 text-xs">Demo: demo@vitarivo.com / vitarivo123</p>}</Card>;
}
