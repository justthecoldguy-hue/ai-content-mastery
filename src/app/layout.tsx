import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "AI Content Mastery — Create Without Limits",
  description: "Master AI-powered content creation, build an audience and monetize your creativity."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
