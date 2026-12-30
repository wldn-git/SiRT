import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SiRT — Portal & Administrasi RT Ramah Lansia",
  description:
    "Sistem informasi warga, pengajuan surat pengantar mudah, transparansi kas RT, dan buku saku sekretaris RT.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-font-scale="normal">
      <body className="min-h-screen bg-[#f8faf9] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
