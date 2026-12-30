import type { Metadata } from "next";
import { DM_Sans, DM_Serif_Display } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "next-themes";
import { ToastProvider } from "@/context/ToastContext";
import { SITE_URL } from "@/lib/site";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const dmSerifDisplay = DM_Serif_Display({
  variable: "--font-dm-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Trackr: Personal Finance Tracker",
    template: "%s | Trackr",
  },
  description:
    "A simple personal finance and expense tracker built for the Philippines. Log transactions, track accounts, set goals, and see where your money actually goes.",
  applicationName: "Trackr",
  appleWebApp: { capable: true, title: "Trackr", statusBarStyle: "default" },
  authors: [{ name: "Trackr" }],
  creator: "Trackr",
  keywords: [
    "personal finance tracker",
    "expense tracker",
    "expense tracker Philippines",
    "budget app",
    "money tracker",
    "Trackr",
  ],
  openGraph: {
    type: "website",
    siteName: "Trackr",
    title: "Trackr: Personal Finance Tracker",
    description: "Know where your money actually goes.",
    url: SITE_URL,
    locale: "en_PH",
  },
  twitter: {
    card: "summary_large_image",
    title: "Trackr: Personal Finance Tracker",
    description: "Know where your money actually goes.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "/",
  },
  verification: {
    google: "rY9SijY4W3VToci9239TIjvxZz95zjdZxk82S-9Qhgw",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Trackr",
  url: SITE_URL,
  description:
    "A simple personal finance and expense tracker built for the Philippines. Log transactions, track accounts, set goals, and get AI-powered insights on where your money actually goes.",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "PHP",
  },
  featureList: [
    "Income and expense tracking",
    "Spending charts and visualizations",
    "Savings goals",
    "AI-powered financial insights",
  ],
  creator: {
    "@type": "Person",
    name: "Leyanne Mayo",
    url: "https://leyannemayo.vercel.app",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${dmSans.variable} ${dmSerifDisplay.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
        >
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
