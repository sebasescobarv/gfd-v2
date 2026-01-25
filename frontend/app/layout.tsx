// app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import ReactQueryProvider from "@/shared/providers/ReactQueryProvider";

export const metadata: Metadata = {
  title: "GFD - Green Field",
  description: "Sistema de gestión minera",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="antialiased">
        <ReactQueryProvider>{children}</ReactQueryProvider>
      </body>
    </html>
  );
}
