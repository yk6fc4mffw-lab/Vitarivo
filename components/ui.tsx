"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider as NextThemeProvider, useTheme } from "next-themes";
import { Activity, CalendarDays, Dumbbell, Flame, GlassWater, Home, Library, LogOut, Moon, Settings, Sun, Target, User, Utensils, Weight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" }) {
  const { className, variant = "primary", ...rest } = props;
  return <button className={cn(variant === "primary" ? "btnx" : variant === "danger" ? "btnx bg-destructive text-destructive-foreground shadow-none" : "btn2", className)} {...rest} />;
}
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) { return <div className={cn("cardx", className)} {...props} />; }
export function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="grid gap-1 text-sm font-semibold">{label}{children}</label>; }
export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) { return <input className={cn("inputx", props.className)} {...props} />; }
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) { return <textarea className={cn("min-h-24 rounded-xl border bg-background/70 p-3 text-sm outline-none focus:ring-2 focus:ring-ring", props.className)} {...props} />; }
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) { return <select className={cn("inputx", props.className)} {...props} />; }
export function Progress({ value }: { value: number }) { return <div className="h-3 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>; }

type Toast = { id: number; text: string; type: "ok" | "error" };
const ToastContext = React.createContext<{ toast: (text: string, type?: Toast["type"]) => void } | null>(null);
export function useToast() { const ctx = React.useContext(ToastContext); if (!ctx) throw new Error("Missing toast provider"); return ctx; }
export function Providers({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<Toast[]>([]);
  const toast = (text: string, type: Toast["type"] = "ok") => {
    const id = Date.now(); setToasts((t) => [...t, { id, text, type }]); setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  };
  return <SessionProvider><NextThemeProvider attribute="class" storageKey="vitarivo-theme" defaultTheme="system" enableSystem><ToastContext.Provider value={{ toast }}>{children}<div className="fixed right-4 top-4 z-50 grid gap-2">{toasts.map((t) => <div key={t.id} className={cn("rounded-xl border bg-card p-3 text-sm font-bold shadow-soft", t.type === "error" && "border-destructive")}>{t.text}</div>)}</div></ToastContext.Provider></NextThemeProvider></SessionProvider>;
}
export function Logo() { return <div className="flex items-center gap-3"><div className="relative grid h-11 w-11 place-items-center rounded-2xl bg-secondary text-primary shadow-glow"><Dumbbell className="h-5 w-5" /><Flame className="absolute -right-1 -top-1 h-4 w-4 fill-primary" /></div><div><b className="text-lg">Vitarivo</b><p className="text-xs text-muted-foreground">Train smart. Eat better.</p></div></div>; }
export function ThemeToggle() { const { theme, setTheme } = useTheme(); return <Button variant="secondary" aria-label="Toggle theme" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}</Button>; }

const nav = [
  ["/dashboard", "Dashboard", Home], ["/meals", "Meals", Utensils], ["/workouts", "Workouts", Dumbbell],
  ["/exercises", "Library", Library], ["/goals", "Goals", Target], ["/weight", "Weight", Weight],
  ["/water", "Water", GlassWater], ["/calendar", "Calendar", CalendarDays], ["/profile", "Profile", User], ["/settings", "Settings", Settings]
] as const;
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const { data } = useSession();
  return <div className="min-h-screen pb-20 lg:pb-0"><aside className="fixed inset-y-0 hidden w-72 border-r bg-background/80 p-5 backdrop-blur-xl lg:block"><Link href="/dashboard"><Logo /></Link><nav className="mt-8 grid gap-1">{nav.map(([href, label, Icon]) => <Link key={href} href={href} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold text-muted-foreground hover:bg-muted", path === href && "bg-secondary text-secondary-foreground")}><Icon className="h-4 w-4" />{label}</Link>)}</nav><div className="absolute bottom-5 left-5 right-5 rounded-2xl border bg-card p-4"><b>{data?.user?.name ?? "Athlete"}</b><p className="truncate text-xs text-muted-foreground">{data?.user?.email}</p><div className="mt-3 flex gap-2"><ThemeToggle /><Button variant="secondary" onClick={() => signOut({ callbackUrl: "/" })}><LogOut className="h-4 w-4" />Logout</Button></div></div></aside><header className="sticky top-0 z-30 border-b bg-background/80 p-3 backdrop-blur-xl lg:hidden"><div className="flex justify-between"><Logo /><ThemeToggle /></div></header><main className="lg:pl-72"><div className="mx-auto max-w-7xl px-4 py-6">{children}</div></main><nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 gap-1 border-t bg-background/90 p-2 backdrop-blur-xl lg:hidden">{nav.slice(0, 5).map(([href, label, Icon]) => <Link key={href} href={href} className={cn("flex flex-col items-center rounded-xl p-2 text-[11px] font-bold text-muted-foreground", path === href && "bg-secondary text-secondary-foreground")}><Icon className="h-4 w-4" />{label}</Link>)}</nav></div>;
}
export function PageTitle({ eyebrow, title }: { eyebrow: string; title: string }) { return <div><p className="font-bold text-primary">{eyebrow}</p><h1 className="text-3xl font-black tracking-tight">{title}</h1></div>; }
export function ConfirmButton({ onConfirm, children }: { onConfirm: () => void; children: React.ReactNode }) { return <Button type="button" variant="danger" onClick={() => window.confirm("Delete this item?") && onConfirm()}>{children}</Button>; }
