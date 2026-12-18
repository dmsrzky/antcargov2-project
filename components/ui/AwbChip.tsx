import Link from "next/link";

/** Nomor resi tampil seperti potongan label: garis barcode kecil + nomor mono */
export default function AwbChip({ no, href }: { no: string; href?: string }) {
  const inner = (
    <span className="inline-flex items-center gap-2 rounded-md border border-line bg-surface px-2 py-1">
      <span aria-hidden className="h-3.5 w-3 bg-[repeating-linear-gradient(90deg,#16161a_0_1px,transparent_1px_2px,#16161a_2px_4px,transparent_4px_5px)]" />
      <span className="awb-no text-[12.5px]">{no}</span>
    </span>
  );
  return href ? <Link href={href} className="hover:[&>span]:border-asphalt">{inner}</Link> : inner;
}
