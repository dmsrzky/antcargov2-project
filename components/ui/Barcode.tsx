import bwipjs from "bwip-js/node";

/** Barcode Code128 asli (bisa di-scan) — dirender di server sebagai SVG. */
export default function Barcode({ value, height = 12, className }: { value: string; height?: number; className?: string }) {
  let svg = "";
  try {
    svg = bwipjs.toSVG({ bcid: "code128", text: value, height, includetext: false, paddingwidth: 0, paddingheight: 0 });
  } catch {
    return null;
  }
  return <div className={className} aria-label={`Barcode ${value}`} dangerouslySetInnerHTML={{ __html: svg.replace("<svg ", '<svg preserveAspectRatio="none" width="100%" height="100%" ') }} />;
}
