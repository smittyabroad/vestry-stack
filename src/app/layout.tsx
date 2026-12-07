import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import Masthead from "./Masthead";
import { getChurchName } from "@/lib/config";
import "./globals.css";

// Branding comes from a runtime env var (one shared tenant image, many
// parishes), so nothing here may be statically prerendered at build time.
export const dynamic = "force-dynamic";

const serif = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const church = getChurchName();
  return {
    title: church ? `Vestry — ${church}` : "Vestry — The Joy Project",
    description: "Shared, link-based file rooms for groups. No login required.",
  };
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const church = getChurchName();
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        <Masthead churchName={church} />
        <main className="container">{children}</main>
        {church && (
          <footer className="vx-footer">
            Hosted by{" "}
            <a
              href="https://joy-project.org/hosting/"
              target="_blank"
              rel="noopener"
            >
              The Joy Project
            </a>
          </footer>
        )}
      </body>
    </html>
  );
}
