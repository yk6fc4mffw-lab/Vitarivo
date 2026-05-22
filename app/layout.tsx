import type { Metadata } from "next";
import { Providers } from "@/components/ui";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Vitarivo",
  description: "Train smart. Eat better. Track everything.",
  applicationName: "Vitarivo",
  metadataBase: new URL("https://vitarivo.com"),
  openGraph: {
    title: "Vitarivo",
    description: "Train smart. Eat better. Track everything.",
    url: "https://vitarivo.com",
    siteName: "Vitarivo",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Vitarivo",
    description: "Train smart. Eat better. Track everything."
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><body className="fitness-bg min-h-screen"><Providers>{children}</Providers></body></html>;
}
