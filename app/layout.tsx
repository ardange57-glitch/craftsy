import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Craftsy — Your Vision. Our Creators.",
    template: "%s · Craftsy",
  },
  description:
    "Craftsy is India's creative services marketplace. Hire verified video editors, graphic designers, thumbnail artists and photo retouchers — with transparent INR pricing and secure Razorpay payments.",
  keywords: [
    "freelance video editor India",
    "reel editing",
    "YouTube thumbnail designer",
    "logo design",
    "graphic design services",
    "creative marketplace India",
  ],
  applicationName: "Craftsy",
  openGraph: {
    type: "website",
    siteName: "Craftsy",
    title: "Craftsy — Your Vision. Our Creators.",
    description:
      "Find talented editors and designers to turn your ideas into professional content. Transparent INR pricing, 3 packages per service, secure payments.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Craftsy — Your Vision. Our Creators.",
    description:
      "Find talented editors and designers to turn your ideas into professional content.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6c4cf1",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} ${geistMono.variable} bg-background`}
    >
      <body className="flex min-h-svh flex-col font-sans">
        <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        <Toaster position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
