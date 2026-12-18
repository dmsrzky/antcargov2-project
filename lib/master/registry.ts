import "server-only";
import type { ColumnDef, FieldDef } from "./types";

/**
 * SATU tempat untuk mendefinisikan semua master data. Halaman list, form
 * tambah/edit, pencarian, dropdown relasi, dan validasi server semuanya
 * dibangkitkan dari sini.
 *
 * Mau tambah master baru? Tambah model di prisma/schema.prisma, lalu tambah
 * satu entri di sini + satu baris menu di lib/nav.ts. Selesai.
 *
 * Keamanan: server HANYA menyimpan field yang tertulis di `fields`. Data lain
 * yang dikirim browser diabaikan (beda dengan versi lama yang menyimpan body
 * apa adanya).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

export type EntityDef = {
  key: string;
  title: string;
  singular: string;
  group: string;
  /** nama delegate Prisma, mis. "provinsi" -> prisma.provinsi */
  model: string;
  fields: FieldDef[];
  columns: ColumnDef[];
  /** ubah 1 baris DB jadi nilai kolom tabel */
  toRow: (r: Row) => Record<string, string | number | boolean | null>;
  include?: Record<string, unknown>;
  search: string[];
  orderBy: Record<string, "asc" | "desc">[];
  /** filter tetap, mis. Staff role=DRIVER */
  where?: Record<string, unknown>;
  /** label opsi dropdown saat entity ini dipakai sebagai relasi */
  optionLabel: (r: Row) => string;
  optionMeta?: (r: Row) => Record<string, string | number | null>;
  optionInclude?: Record<string, unknown>;
  /** link tambahan per baris di halaman list */
  rowLinks?: { label: string; href: (id: number) => string }[];
};

const aktif: FieldDef = { name: "aktif", label: "Aktif", type: "bool", defaultValue: true, hint: "Nonaktif = tidak muncul di pilihan menu lain" };
const aktifCol: ColumnDef = { key: "aktif", label: "Status", kind: "bool" };

function staff(key: string, role: "MARKETING" | "DRIVER" | "COURIER", title: string): EntityDef {
  return {
    key, title, singular: title, group: "Logistics Division", model: "staff",
    where: { role },
    fields: [
      { name: "nama", label: "Nama", type: "text", required: true },
      { name: "ktp", label: "No. KTP", type: "text" },
      { name: "telp", label: "No. HP", type: "tel" },
      { name: "cabang", label: "Cabang", type: "text", placeholder: "Denpasar" },
      aktif,
    ],
    columns: [
      { key: "nama", label: "Nama" },
      { key: "telp", label: "No. HP", kind: "mono" },
      { key: "cabang", label: "Cabang", hideOnMobile: true },
      aktifCol,
    ],
    toRow: (r) => ({ nama: r.nama, telp: r.telp, cabang: r.cabang, aktif: r.aktif }),
    search: ["nama", "telp", "cabang"],
    orderBy: [{ nama: "asc" }],
    optionLabel: (r) => (r.cabang ? `${r.nama} · ${r.cabang}` : r.nama),
  };
}

const wilayahKab = (r: Row) => (r.jenis === "Kota" ? `Kota ${r.nama}` : `Kab. ${r.nama}`);

export const ENTITIES: EntityDef[] = [
  // ── Logistics Area
  {
    key: "group-area", title: "Group Area", singular: "Group Area", group: "Logistics Area", model: "groupArea",
    fields: [{ name: "nama", label: "Nama group area", type: "text", required: true }, aktif],
    columns: [{ key: "nama", label: "Nama" }, { key: "jumlah", label: "Provinsi", kind: "num" }, aktifCol],
    include: { _count: { select: { provinsi: true } } },
    toRow: (r) => ({ nama: r.nama, jumlah: r._count.provinsi, aktif: r.aktif }),
    search: ["nama"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
  },
  {
    key: "provinsi", title: "Provinsi", singular: "Provinsi", group: "Logistics Area", model: "provinsi",
    fields: [
      { name: "nama", label: "Nama provinsi", type: "text", required: true },
      { name: "kode", label: "Kode", type: "text", hint: "Opsional, mis. kode Kemendagri" },
      { name: "groupAreaId", label: "Group area", type: "relation", relation: "group-area" },
      aktif,
    ],
    columns: [{ key: "nama", label: "Provinsi" }, { key: "kode", label: "Kode", kind: "mono" }, { key: "group", label: "Group Area" }, aktifCol],
    include: { groupArea: true },
    toRow: (r) => ({ nama: r.nama, kode: r.kode, group: r.groupArea?.nama ?? "-", aktif: r.aktif }),
    search: ["nama", "kode"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
  },
  {
    key: "kabupaten", title: "Kabupaten / Kota", singular: "Kabupaten / Kota", group: "Logistics Area", model: "kabupaten",
    fields: [
      { name: "provinsiId", label: "Provinsi", type: "relation", relation: "provinsi", required: true },
      { name: "jenis", label: "Jenis", type: "select", required: true, options: [{ value: "Kota", label: "Kota" }, { value: "Kabupaten", label: "Kabupaten" }], defaultValue: "Kota" },
      { name: "nama", label: "Nama", type: "text", required: true, hint: "Tanpa kata Kota/Kabupaten, mis. Denpasar" },
      { name: "kode", label: "Kode", type: "text" },
      { name: "branchGroup", label: "Branch group", type: "text" },
      aktif,
    ],
    columns: [{ key: "nama", label: "Kabupaten / Kota" }, { key: "provinsi", label: "Provinsi" }, { key: "branch", label: "Branch Group", hideOnMobile: true }, aktifCol],
    include: { provinsi: true },
    toRow: (r) => ({ nama: wilayahKab(r), provinsi: r.provinsi.nama, branch: r.branchGroup, aktif: r.aktif }),
    search: ["nama", "kode"], orderBy: [{ nama: "asc" }],
    optionLabel: (r) => `${wilayahKab(r)}${r.provinsi ? ` — ${r.provinsi.nama}` : ""}`,
    optionInclude: { provinsi: true },
  },
  {
    key: "kecamatan", title: "Kecamatan", singular: "Kecamatan", group: "Logistics Area", model: "kecamatan",
    fields: [
      { name: "kabupatenId", label: "Kabupaten / Kota", type: "relation", relation: "kabupaten", required: true },
      { name: "nama", label: "Nama kecamatan", type: "text", required: true },
      { name: "kode", label: "Kode", type: "text" },
      aktif,
    ],
    columns: [{ key: "nama", label: "Kecamatan" }, { key: "kab", label: "Kabupaten / Kota" }, aktifCol],
    include: { kabupaten: true },
    toRow: (r) => ({ nama: r.nama, kab: wilayahKab(r.kabupaten), aktif: r.aktif }),
    search: ["nama", "kode"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
  },
  {
    key: "kelurahan", title: "Kelurahan", singular: "Kelurahan", group: "Logistics Area", model: "kelurahan",
    fields: [
      { name: "kecamatanId", label: "Kecamatan", type: "relation", relation: "kecamatan", required: true },
      { name: "nama", label: "Nama kelurahan / desa", type: "text", required: true },
      { name: "kode", label: "Kode", type: "text" },
      aktif,
    ],
    columns: [{ key: "nama", label: "Kelurahan" }, { key: "kec", label: "Kecamatan" }, { key: "kab", label: "Kabupaten / Kota", hideOnMobile: true }, aktifCol],
    include: { kecamatan: { include: { kabupaten: true } } },
    toRow: (r) => ({ nama: r.nama, kec: r.kecamatan.nama, kab: wilayahKab(r.kecamatan.kabupaten), aktif: r.aktif }),
    search: ["nama", "kode"], orderBy: [{ nama: "asc" }],
    optionLabel: (r) => r.nama,
    optionInclude: { kodePos: { where: { aktif: true }, take: 1 } },
    optionMeta: (r) => ({ kodePos: r.kodePos?.[0]?.kode ?? null }),
  },
  {
    key: "kode-pos", title: "Kode Pos", singular: "Kode Pos", group: "Logistics Area", model: "kodePos",
    fields: [
      { name: "kelurahanId", label: "Kelurahan", type: "relation", relation: "kelurahan", required: true },
      { name: "kode", label: "Kode pos", type: "text", required: true, placeholder: "80228" },
      aktif,
    ],
    columns: [{ key: "kode", label: "Kode Pos", kind: "mono" }, { key: "kel", label: "Kelurahan" }, { key: "kec", label: "Kecamatan", hideOnMobile: true }, aktifCol],
    include: { kelurahan: { include: { kecamatan: true } } },
    toRow: (r) => ({ kode: r.kode, kel: r.kelurahan.nama, kec: r.kelurahan.kecamatan.nama, aktif: r.aktif }),
    search: ["kode"], orderBy: [{ kode: "asc" }], optionLabel: (r) => r.kode,
  },

  // ── Logistics Division
  staff("marketing", "MARKETING", "Marketing"),
  staff("driver", "DRIVER", "Driver"),
  staff("courier", "COURIER", "Courier"),

  // ── Logistics Services
  {
    key: "moda", title: "Moda", singular: "Moda", group: "Logistics Services", model: "moda",
    fields: [
      { name: "nama", label: "Nama moda", type: "text", required: true, placeholder: "DARAT" },
      { name: "pembagi", label: "Pembagi volume", type: "int", required: true, defaultValue: 4000, hint: "Berat volume = P×L×T (cm) ÷ angka ini. Umumnya darat 4000, udara 6000." },
      aktif,
    ],
    columns: [{ key: "nama", label: "Moda" }, { key: "pembagi", label: "Pembagi", kind: "num" }, aktifCol],
    toRow: (r) => ({ nama: r.nama, pembagi: r.pembagi, aktif: r.aktif }),
    search: ["nama"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
    optionMeta: (r) => ({ pembagi: r.pembagi }),
  },
  {
    key: "layanan", title: "Service Delivery", singular: "Layanan", group: "Logistics Services", model: "layanan",
    fields: [
      { name: "nama", label: "Nama layanan", type: "text", required: true, placeholder: "Reguler" },
      { name: "modaId", label: "Moda default", type: "relation", relation: "moda" },
      aktif,
    ],
    columns: [{ key: "nama", label: "Layanan" }, { key: "moda", label: "Moda" }, aktifCol],
    include: { moda: true },
    toRow: (r) => ({ nama: r.nama, moda: r.moda?.nama ?? "-", aktif: r.aktif }),
    search: ["nama"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
    optionMeta: (r) => ({ modaId: r.modaId }),
  },
  {
    key: "jenis-kiriman", title: "Content Delivery", singular: "Jenis kiriman", group: "Logistics Services", model: "jenisKiriman",
    fields: [{ name: "nama", label: "Nama", type: "text", required: true, placeholder: "DOC / PAC" }, aktif],
    columns: [{ key: "nama", label: "Jenis kiriman" }, aktifCol],
    toRow: (r) => ({ nama: r.nama, aktif: r.aktif }),
    search: ["nama"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
  },
  {
    key: "billing-type", title: "Billing Type", singular: "Billing type", group: "Logistics Services", model: "billingType",
    fields: [{ name: "nama", label: "Nama", type: "text", required: true }, aktif],
    columns: [{ key: "nama", label: "Billing type" }, aktifCol],
    toRow: (r) => ({ nama: r.nama, aktif: r.aktif }),
    search: ["nama"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
  },

  // ── Logistics Vehicle
  {
    key: "vehicle-type", title: "Vehicle Type", singular: "Tipe kendaraan", group: "Logistics Vehicle", model: "vehicleType",
    fields: [{ name: "nama", label: "Nama tipe", type: "text", required: true, placeholder: "CDD Box" }, aktif],
    columns: [{ key: "nama", label: "Tipe" }, { key: "jumlah", label: "Kendaraan", kind: "num" }, aktifCol],
    include: { _count: { select: { vehicle: true } } },
    toRow: (r) => ({ nama: r.nama, jumlah: r._count.vehicle, aktif: r.aktif }),
    search: ["nama"], orderBy: [{ nama: "asc" }], optionLabel: (r) => r.nama,
  },
  {
    key: "vehicle", title: "Vehicles", singular: "Kendaraan", group: "Logistics Vehicle", model: "vehicle",
    fields: [
      { name: "nopol", label: "No. polisi", type: "text", required: true, placeholder: "DK 1234 AB" },
      { name: "nama", label: "Nama / sebutan", type: "text", required: true },
      { name: "vehicleTypeId", label: "Tipe kendaraan", type: "relation", relation: "vehicle-type" },
      { name: "cabang", label: "Cabang", type: "text" },
      aktif,
    ],
    columns: [{ key: "nopol", label: "No. Polisi", kind: "mono" }, { key: "nama", label: "Nama" }, { key: "tipe", label: "Tipe" }, { key: "cabang", label: "Cabang", hideOnMobile: true }, aktifCol],
    include: { vehicleType: true },
    toRow: (r) => ({ nopol: r.nopol, nama: r.nama, tipe: r.vehicleType?.nama ?? "-", cabang: r.cabang, aktif: r.aktif }),
    search: ["nopol", "nama"], orderBy: [{ nopol: "asc" }], optionLabel: (r) => `${r.nopol} · ${r.nama}`,
  },

  // ── Marketing & Sales
  {
    key: "customer", title: "Customer", singular: "Customer", group: "Marketing & Sales", model: "customer",
    fields: [
      { name: "nama", label: "Nama customer", type: "text", required: true, full: true, section: "Data customer" },
      { name: "alamat1", label: "Alamat", type: "text", full: true, section: "Data customer" },
      { name: "alamat2", label: "Alamat (baris 2)", type: "text", full: true, section: "Data customer" },
      { name: "kabupatenId", label: "Kabupaten / Kota", type: "relation", relation: "kabupaten", section: "Data customer" },
      { name: "kecamatanId", label: "Kecamatan", type: "relation", relation: "kecamatan", dependsOn: "kabupatenId", parentField: "kabupatenId", section: "Data customer" },
      { name: "kelurahanId", label: "Kelurahan", type: "relation", relation: "kelurahan", dependsOn: "kecamatanId", parentField: "kecamatanId", fill: { from: "kodePos", to: "kodePos" }, section: "Data customer" },
      { name: "kodePos", label: "Kode pos", type: "text", hint: "Terisi otomatis dari kelurahan", section: "Data customer" },
      { name: "telp", label: "Telepon", type: "tel", section: "Data customer" },
      { name: "fax", label: "Fax", type: "text", section: "Data customer" },
      { name: "contactPerson", label: "Contact person", type: "text", section: "Data customer" },
      { name: "email", label: "Email", type: "email", section: "Data customer" },
      { name: "marketingId", label: "Marketing", type: "relation", relation: "marketing", section: "Penagihan" },
      { name: "cabang", label: "Cabang", type: "text", section: "Penagihan" },
      { name: "billingTypeId", label: "Bill type", type: "relation", relation: "billing-type", section: "Penagihan" },
      { name: "termHari", label: "Term (hari)", type: "int", section: "Penagihan" },
      { name: "pod", label: "POD", type: "text", section: "Penagihan" },
      { name: "waNotif", label: "Notifikasi WhatsApp", type: "bool", section: "Penagihan" },
      { name: "aktif", label: "Aktif", type: "bool", defaultValue: true, section: "Penagihan" },
      { name: "npwp", label: "NPWP", type: "text", section: "NPWP & bank" },
      { name: "npwpNama", label: "Nama di NPWP", type: "text", section: "NPWP & bank" },
      { name: "npwpAlamat", label: "Alamat NPWP", type: "text", full: true, section: "NPWP & bank" },
      { name: "npwpKota", label: "Kota NPWP", type: "text", section: "NPWP & bank" },
      { name: "npwpKodePos", label: "Kode pos NPWP", type: "text", section: "NPWP & bank" },
      { name: "bankNama", label: "Bank / keterangan", type: "text", section: "NPWP & bank" },
      { name: "bankCabang", label: "Cabang bank", type: "text", section: "NPWP & bank" },
      { name: "bankAktif", label: "Data bank aktif", type: "bool", section: "NPWP & bank" },
    ],
    columns: [
      { key: "nama", label: "Customer" },
      { key: "kota", label: "Kota" },
      { key: "telp", label: "Telepon", kind: "mono", hideOnMobile: true },
      { key: "billing", label: "Bill type", hideOnMobile: true },
      { key: "tarif", label: "Tarif", kind: "num" },
      aktifCol,
    ],
    include: { kabupaten: true, billingType: true, _count: { select: { tarif: true } } },
    toRow: (r) => ({
      nama: r.nama, kota: r.kabupaten ? wilayahKab(r.kabupaten) : "-", telp: r.telp, billing: r.billingType?.nama ?? "-",
      tarif: r._count.tarif, aktif: r.aktif,
    }),
    search: ["nama", "telp", "contactPerson", "email"], orderBy: [{ nama: "asc" }],
    optionLabel: (r) => r.nama,
    rowLinks: [{ label: "Tarif", href: (id) => `/master/customer/${id}/tarif` }],
  },
  {
    key: "consignee", title: "Consignee", singular: "Consignee", group: "Marketing & Sales", model: "consignee",
    fields: [
      { name: "customerId", label: "Milik customer", type: "relation", relation: "customer", full: true, section: "Penerima", hint: "Penerima ini akan muncul sebagai pilihan saat customer tsb membuat AWB" },
      { name: "nama", label: "Nama penerima", type: "text", required: true, full: true, section: "Penerima" },
      { name: "alamat1", label: "Alamat", type: "text", full: true, section: "Penerima" },
      { name: "alamat2", label: "Alamat (baris 2)", type: "text", full: true, section: "Penerima" },
      { name: "provinsiId", label: "Provinsi", type: "relation", relation: "provinsi", section: "Penerima" },
      { name: "kabupatenId", label: "Kabupaten / Kota", type: "relation", relation: "kabupaten", dependsOn: "provinsiId", parentField: "provinsiId", section: "Penerima" },
      { name: "kecamatanId", label: "Kecamatan", type: "relation", relation: "kecamatan", dependsOn: "kabupatenId", parentField: "kabupatenId", section: "Penerima" },
      { name: "kelurahanId", label: "Kelurahan", type: "relation", relation: "kelurahan", dependsOn: "kecamatanId", parentField: "kecamatanId", fill: { from: "kodePos", to: "kodePos" }, section: "Penerima" },
      { name: "kodePos", label: "Kode pos", type: "text", section: "Penerima" },
      { name: "telp", label: "Telepon", type: "tel", section: "Kontak" },
      { name: "fax", label: "Fax", type: "text", section: "Kontak" },
      { name: "pic", label: "PIC", type: "text", section: "Kontak" },
      { name: "email", label: "Email", type: "email", section: "Kontak" },
      { name: "cabang", label: "Cabang", type: "text", section: "Kontak" },
      { name: "aktif", label: "Aktif", type: "bool", defaultValue: true, section: "Kontak" },
    ],
    columns: [
      { key: "nama", label: "Penerima" },
      { key: "kota", label: "Kota" },
      { key: "customer", label: "Customer", hideOnMobile: true },
      { key: "telp", label: "Telepon", kind: "mono", hideOnMobile: true },
      aktifCol,
    ],
    include: { kabupaten: true, customer: true },
    toRow: (r) => ({ nama: r.nama, kota: r.kabupaten ? wilayahKab(r.kabupaten) : "-", customer: r.customer?.nama ?? "-", telp: r.telp, aktif: r.aktif }),
    search: ["nama", "telp", "pic"], orderBy: [{ nama: "asc" }],
    optionLabel: (r) => (r.kabupaten ? `${r.nama} — ${wilayahKab(r.kabupaten)}` : r.nama),
    optionInclude: { kabupaten: true },
  },
];

export function getEntity(key: string): EntityDef | undefined {
  return ENTITIES.find((e) => e.key === key);
}

export function toClientEntity(e: EntityDef) {
  return { key: e.key, title: e.title, singular: e.singular, group: e.group, fields: e.fields };
}

export { wilayahKab };
