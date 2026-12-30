import PortalWargaClient from "@/components/PortalWargaClient";
import { getDb, getKasSummary, getProfilRT, PengumumanKegiatan } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const db = await getDb();
  const profil = await getProfilRT(false);
  const kasSummary = await getKasSummary();
  const pengumuman = await db.all<PengumumanKegiatan>(
    "SELECT * FROM pengumuman_kegiatan WHERE aktif = 1 ORDER BY penting DESC, id DESC LIMIT 10"
  );

  return (
    <PortalWargaClient
      profil={profil}
      pengumuman={pengumuman}
      kasSummary={kasSummary}
    />
  );
}
