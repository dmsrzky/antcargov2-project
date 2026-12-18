import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { laporanRows, parseLaporanFilter } from "@/lib/laporan";
import { AWB_STATUS } from "@/lib/format";
import { wilayahKab } from "@/lib/master/registry";

/**
 * Export Excel "Detail Transaksi" — kolom & layout disalin dari file export
 * sistem lama (83 kolom, A..CE). Kolom yang datanya belum ada di sistem baru
 * (vendor, DRS, kapal, invoice, PO) dibiarkan kosong dulu.
 */
const COLUMN_HEADERS = [
  "No.", "Tanggal", "No. Resi", "Nomor DO", "Vendor", "Asal", "Asal Detail",
  "Tujuan", "Tujuan Detail", "Pelanggan", "Marketing Customer", "Layanan", "Tipe D/P",
  "Moda By", "Nama", "Alamat", "Kota", "Kode Pos", "No. Telepon", "Provinsi",
  "Negara", "Nama", "Alamat", "Kota", "Kode Pos", "No. Telepon", "Provinsi", "Negara",
  "Barang", "Koli", "Berat", "Volume",
  "Harga/Kg", "Biaya Lain", "Diskon", "Biaya Pengiriman", "PPN", "Biaya Asuransi",
  "Biaya Packing", "Biaya Pickup", "Potongan", "Grand Total",
  "CASH", "TUNAI - TRANSFER", "KREDIT", "COD",
  "Agent DRS", "Vendor DRS", "No Manifest Pemberangkatan", "No Kendaraan", "Driver",
  "Nama Kapal", "Nama Pelayaran", "No Pelayaran", "Tanggal Manifest Pemberangkatan",
  "Tanggal Gudang Tujuan", "No DRS ", "No Kendaraan", "Driver", "Tanggal DRS",
  "Tanggal Terima", "Nama Penerima", "Keterangan", "Tanggal POD Kembali",
  "Tanggal POD Apporved", "Status",
  "Invoice No.", "Jumlah Pembayaran", "Nama Bank", "Closed Date",
  "Status", "No. PO", "Jumlah Pembayaran", "Jumlah Tagihan", "Nama Bank",
  "Description 1", "Description 2", "Closed Date",
  "Total Transaksi", "Jumlah Bayar", "Tanggal bayar", "No Rek", "Keterangan",
];
const GROUP_HEADERS = [
  { label: "Detail Resi", start: 1, end: 13 },
  { label: "Pengirim", start: 14, end: 20 },
  { label: "Penerima Barang", start: 21, end: 27 },
  { label: "Biaya", start: 32, end: 40 },
  { label: "Jenis Tagihan", start: 41, end: 44 },
  { label: "Invoice", start: 66, end: 69 },
  { label: "PO", start: 71, end: 76 },
];
const RED_HEADERS = ["Asal Detail", "Tujuan Detail"];
const YELLOW = "FFF0FF00";
const GRAY = "FFBCBCBC";
const TITLE_MERGE_END = 66;
const THIN = { style: "thin" as const, color: { argb: "FF000000" } };
const FULL_BORDER = { top: THIN, left: THIN, bottom: THIN, right: THIN };
const MONEY = "#,##0";

const jkt = (d: Date | null | undefined) => (d ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d) : null);

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Harus login" }, { status: 401 });

  const f = parseLaporanFilter(Object.fromEntries(req.nextUrl.searchParams));
  const rows = await laporanRows(f, { take: 20000 });
  const pelanggan = f.customerId ? (await prisma.customer.findUnique({ where: { id: f.customerId } }))?.nama ?? "-" : "Semua Customer";

  const totalCols = COLUMN_HEADERS.length;
  const wb = new ExcelJS.Workbook();
  const sheet = wb.addWorksheet(`${f.dari}-${f.sampai}`.slice(0, 31));
  const baseFont = { name: "Calibri", size: 11 } as const;

  [`Detail Transaksi`, `Dari Tanggal :  ${f.dari}`, `Sampai Tanggal   :  ${f.sampai}`, `Pelanggan : ${pelanggan}`].forEach((text, i) => {
    sheet.mergeCells(i + 1, 1, i + 1, TITLE_MERGE_END);
    const cell = sheet.getCell(i + 1, 1);
    cell.value = text;
    cell.font = { ...baseFont, bold: true };
  });

  for (let c = 1; c <= totalCols; c++) {
    const cell = sheet.getCell(5, c);
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: YELLOW } };
    cell.font = { ...baseFont, bold: true };
    cell.border = FULL_BORDER;
    cell.alignment = { horizontal: "center" };
  }
  GROUP_HEADERS.forEach((g) => {
    sheet.mergeCells(5, g.start, 5, g.end);
    sheet.getCell(5, g.start).value = g.label;
  });
  COLUMN_HEADERS.forEach((label, idx) => {
    const cell = sheet.getCell(6, idx + 1);
    cell.value = label;
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: YELLOW } };
    cell.font = { ...baseFont, bold: true, color: RED_HEADERS.includes(label) ? { argb: "FFFF0000" } : undefined };
    cell.border = FULL_BORDER;
    cell.alignment = { horizontal: "center" };
  });

  // Data mulai baris 9 (7 & 8 = SUB TOTAL / GRAND TOTAL seperti file asli)
  const sums: Record<number, number> = {};
  const add = (col: number, v: number) => (sums[col] = (sums[col] ?? 0) + v);
  rows.forEach((a, i) => {
    const r = 9 + i;
    const diskon = Math.round((a.biayaKirim * a.diskonPersen) / 100);
    const subtotal = a.biayaKirim - diskon + a.biayaHandling + a.biayaPacking + a.biayaAsuransi + a.biayaLain;
    const ppn = a.grandTotal - subtotal;
    const bayar = a.paymentItems.reduce((s, p) => s + p.jumlah, 0);
    const lastPay = a.paymentItems.at(-1)?.payment;
    const v: (string | number | null)[] = new Array(totalCols).fill(null);
    const set = (col: number, val: string | number | null | undefined) => (v[col - 1] = val ?? null);
    set(1, i + 1); set(2, jkt(a.tanggal)); set(3, a.noAwb); set(4, a.noDo);
    set(6, a.asal.nama); set(7, wilayahKab(a.asal)); set(8, a.tujuan.nama); set(9, wilayahKab(a.tujuan));
    set(10, a.customer?.nama ?? "Umum"); set(11, a.customer?.marketing?.nama); set(12, a.layanan?.nama); set(13, a.jenisKiriman?.nama); set(14, a.moda?.nama);
    set(15, a.pengirimNama); set(16, a.pengirimAlamat); set(17, a.asal.nama); set(19, a.pengirimTelp); set(20, a.asal.provinsi.nama); set(21, "Indonesia");
    set(22, a.penerimaNama); set(23, a.penerimaAlamat); set(24, a.tujuan.nama); set(25, a.consignee?.kelurahan?.kodePos[0]?.kode ?? a.consignee?.kodePos);
    set(26, a.penerimaTelp); set(27, a.tujuan.provinsi.nama); set(28, "Indonesia");
    set(29, a.isiBarang); set(30, a.koli); set(31, a.beratTagih); set(32, a.beratVolume);
    set(33, a.hargaPerKg); set(34, a.biayaLain + a.biayaHandling); set(35, diskon); set(36, a.biayaKirim); set(37, ppn);
    set(38, a.biayaAsuransi); set(39, a.biayaPacking); set(42, a.grandTotal);
    set(a.metodeBayar === "CASH" ? 43 : a.metodeBayar === "TUNAI_TRANSFER" ? 44 : a.metodeBayar === "KREDIT" ? 45 : 46, a.grandTotal);
    set(49, a.manifest?.noManifest); set(50, a.manifest?.vehicle?.nopol); set(51, a.manifest?.driver?.nama);
    set(55, jkt(a.manifest?.berangkatAt)); set(56, jkt(a.manifest?.tibaAt));
    set(61, jkt(a.diterimaAt)); set(62, a.diterimaOleh); set(63, a.keterangan); set(66, AWB_STATUS[a.status]);
    set(79, a.grandTotal); set(80, bayar); set(81, jkt(lastPay?.tanggal)); set(83, lastPay?.noPayment);
    v.forEach((val, c) => {
      const cell = sheet.getCell(r, c + 1);
      cell.value = val;
      cell.border = FULL_BORDER;
      cell.font = baseFont;
      if (typeof val === "number" && c + 1 >= 33) cell.numFmt = MONEY;
    });
    [30, 31, 32, 42, 43, 44, 45, 46, 79, 80].forEach((c) => add(c, Number(v[c - 1] ?? 0)));
  });

  const totalRow = (rowNum: number, label: string, cols: number[]) => {
    sheet.mergeCells(rowNum, 1, rowNum, 29);
    for (let c = 1; c <= totalCols; c++) {
      const cell = sheet.getCell(rowNum, c);
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GRAY } };
      cell.font = { ...baseFont, bold: true };
      cell.border = FULL_BORDER;
    }
    const lc = sheet.getCell(rowNum, 1);
    lc.value = label;
    lc.alignment = { horizontal: "right" };
    cols.forEach((c) => {
      const cell = sheet.getCell(rowNum, c);
      cell.value = Math.round((sums[c] ?? 0) * 100) / 100;
      if (c >= 33) cell.numFmt = MONEY;
    });
  };
  totalRow(7, "SUB TOTAL", [30, 31, 32, 43, 44, 45, 46]);
  totalRow(8, "GRAND TOTAL", [42, 79, 80]);

  for (let c = 1; c <= totalCols; c++) sheet.getColumn(c).width = Math.max((COLUMN_HEADERS[c - 1] || "").length + 4, 10);
  sheet.getColumn(3).width = 16;
  sheet.views = [{ state: "frozen", xSplit: 3, ySplit: 6 }];

  const buffer = await wb.xlsx.writeBuffer();
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="Detail_Transaksi_${f.dari}_${f.sampai}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
