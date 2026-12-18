import "server-only";
import { prisma } from "@/lib/prisma";
import { getEntity, type EntityDef } from "./registry";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const delegateOf = (e: EntityDef) => (prisma as any)[e.model];

/** Label untuk relasi yang sudah terisi di form edit (mis. kabupatenId=3 -> "Kota Denpasar") */
export async function relationLabels(e: EntityDef, record: Record<string, unknown>) {
  const out: Record<string, string> = {};
  await Promise.all(
    e.fields
      .filter((f) => f.type === "relation" && record[f.name])
      .map(async (f) => {
        const target = getEntity(f.relation!)!;
        const row = await delegateOf(target).findUnique({ where: { id: record[f.name] as number }, include: target.optionInclude });
        if (row) out[f.name] = target.optionLabel(row);
      }),
  );
  return out;
}
