import type { Metadata } from "next";
import "@fontsource-variable/noto-sans-jp";
import "@fontsource/shippori-mincho-b1/700.css";
import "@fontsource/shippori-mincho-b1/800.css";
import "@fontsource/klee-one/600.css";
import { siteDescription, siteTitle } from "./content/site";
import "./globals.scss";

export const metadata: Metadata = {
  title: { default: siteTitle, template: `%s | ${siteTitle}` },
  description: siteDescription,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
