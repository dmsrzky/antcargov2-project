import { cookies } from "next/headers";
import Sidebar from "@/components/layout/Sidebar";
import FlashToast, { type Flash } from "@/components/ui/FlashToast";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  let flash: Flash | null = null;
  try {
    const raw = (await cookies()).get("ant_flash")?.value;
    if (raw) flash = JSON.parse(raw);
  } catch {}

  return (
    <div className="lg:flex">
      <Sidebar user={{ nama: user.nama, role: user.role, cabang: user.cabang }} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-9">
        <div className="mx-auto max-w-[1400px] animate-rise">{children}</div>
      </main>
      <FlashToast flash={flash} />
    </div>
  );
}
