import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "UNESCO World Heritage Sites Map",
  description: "Interactive map of UNESCO World Heritage Sites around the world.",
  openGraph: {
    title: "UNESCO World Heritage Sites Map",
    description: "Interactive map of UNESCO World Heritage Sites around the world.",
    type: "website",
  },
};

export const viewport = {
  viewportFit: 'cover',
  shrinkToFit: false
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
