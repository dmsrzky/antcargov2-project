/**
 * Tipe konfigurasi master data. File ini aman dipakai di browser (tidak ada
 * fungsi / Prisma) — bagian "fields" dikirim ke form di client.
 */
export type FieldType = "text" | "textarea" | "int" | "float" | "email" | "tel" | "bool" | "select" | "relation";

export type FieldDef = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  hint?: string;
  placeholder?: string;
  /** Lebar di grid 2 kolom */
  full?: boolean;
  section?: string;
  /** type=select */
  options?: { value: string; label: string }[];
  /** type=relation: kunci entity tujuan (lihat registry) */
  relation?: string;
  /** Field lain di form ini yang jadi induk (mis. kecamatanId bergantung kabupatenId) */
  dependsOn?: string;
  /** Nama kolom di entity tujuan yang dicocokkan dengan nilai induk */
  parentField?: string;
  /** Setelah opsi dipilih, isi field lain dari data opsi (mis. kodePos dari kelurahan) */
  fill?: { from: string; to: string };
  defaultValue?: string | number | boolean;
};

export type ColumnDef = {
  key: string;
  label: string;
  kind?: "text" | "bool" | "mono" | "num";
  /** kolom lebar / disembunyikan di HP */
  hideOnMobile?: boolean;
};

export type ClientEntity = {
  key: string;
  title: string;
  singular: string;
  group: string;
  fields: FieldDef[];
};

export type Option = { id: number; label: string; meta?: Record<string, string | number | null> };
