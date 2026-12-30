import { redirect } from "next/navigation";
import PengurusShell from "@/components/PengurusShell";
import { getPengurusSession } from "@/lib/auth";
import { getPendingSuratCount, getProfilRT } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function PengurusLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getPengurusSession();
  if (!session) {
    redirect("/login");
  }
  const profil = await getProfilRT(false);
  const pendingSurat = await getPendingSuratCount();

  return (
    <PengurusShell
      role={session.role}
      username={session.username}
      rtLabel={`RT ${profil.nomor_rt} / RW ${profil.nomor_rw}`}
      pendingSurat={pendingSurat}
    >
      {children}
    </PengurusShell>
  );
}
