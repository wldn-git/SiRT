import { redirect } from "next/navigation";
import BukuSakuClient from "@/components/BukuSakuClient";
import { getPengurusSession } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export default async function BukuSakuPage() {
  const session = await getPengurusSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "Sekretaris") {
    redirect("/pengurus/petunjuk");
  }
  return <BukuSakuClient />;
}
