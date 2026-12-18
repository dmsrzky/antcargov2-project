/**
 * Struktur menu — mengikuti urutan & nama sidebar sistem lama supaya staf
 * tidak perlu belajar ulang. Tambah menu baru cukup di sini.
 *   live = sudah jalan pakai database
 *   soon = halaman "segera" (posisi menu sudah ada, isinya menyusul)
 */
export type NavItem = { label: string; href: string; status?: "live" | "soon"; adminOnly?: boolean };
export type NavSection = { heading?: string; items: NavItem[] };
export type NavGroup = { label: string; icon: string; href?: string; sections?: NavSection[]; adminOnly?: boolean };

const soon = (label: string, slug: string): NavItem => ({ label, href: `/segera/${slug}`, status: "soon" });

export const NAV: NavGroup[] = [
  { label: "Dashboard", icon: "dashboard", href: "/dashboard" },
  {
    label: "Module",
    icon: "module",
    sections: [
      {
        heading: "Customer Service",
        items: [
          { label: "On Site (AWB)", href: "/transaksi/awb" },
          { label: "Manifest", href: "/manifest" },
          soon("City Courier (DRS)", "drs"),
          soon("Complaint", "complaint"),
        ],
      },
      {
        heading: "Marketing & Sales",
        items: [
          { label: "Customer", href: "/master/customer" },
          { label: "Consignee", href: "/master/consignee" },
        ],
      },
    ],
  },
  {
    label: "Payment",
    icon: "payment",
    sections: [
      {
        items: [
          { label: "List Payment", href: "/pembayaran" },
          { label: "List Batal Payment", href: "/pembayaran/batal" },
        ],
      },
    ],
  },
  {
    label: "Laporan-Laporan",
    icon: "report",
    sections: [
      {
        heading: "Laporan Cabang",
        items: [
          { label: "Detail Transaksi", href: "/laporan/detail-transaksi" },
          soon("Rekap Transaksi", "rekap-transaksi"),
          soon("Manifest Outbound", "manifest-outbound"),
        ],
      },
      {
        items: [
          soon("Finance Report", "finance-report"),
          soon("Laporan Kurir", "laporan-kurir"),
          soon("Reports Customer", "reports-customer"),
          soon("Backup", "backup"),
        ],
      },
    ],
  },
  {
    label: "Master Data",
    icon: "master",
    sections: [
      {
        heading: "Logistics Area",
        items: [
          { label: "Group Area", href: "/master/group-area" },
          { label: "Provinsi", href: "/master/provinsi" },
          { label: "Kabupaten / Kota", href: "/master/kabupaten" },
          { label: "Kecamatan", href: "/master/kecamatan" },
          { label: "Kelurahan", href: "/master/kelurahan" },
          { label: "Kode Pos", href: "/master/kode-pos" },
        ],
      },
      {
        heading: "Logistics Division",
        items: [
          { label: "Marketing", href: "/master/marketing" },
          { label: "Driver", href: "/master/driver" },
          { label: "Courier", href: "/master/courier" },
        ],
      },
      {
        heading: "Logistics Services",
        items: [
          { label: "Moda", href: "/master/moda" },
          { label: "Service Delivery", href: "/master/layanan" },
          { label: "Content Delivery", href: "/master/jenis-kiriman" },
          { label: "Billing Type", href: "/master/billing-type" },
          soon("Global Parameter", "global-parameter"),
        ],
      },
      {
        heading: "Logistics Vehicle",
        items: [
          { label: "Vehicle Type", href: "/master/vehicle-type" },
          { label: "Vehicles", href: "/master/vehicle" },
        ],
      },
      {
        heading: "Vendor",
        items: [soon("Vendors", "vendor"), soon("Services Vendor", "services-vendor"), soon("Inventory Resi", "inventory-resi")],
      },
    ],
  },
  {
    label: "Kantor",
    icon: "office",
    sections: [{ items: [soon("Perusahaan", "perusahaan"), soon("Kantor Cabang", "kantor-cabang"), soon("Agent", "agent")] }],
  },
  {
    label: "System Setting",
    icon: "settings",
    adminOnly: true,
    sections: [
      {
        items: [
          { label: "User Management", href: "/pengaturan/pengguna" },
          soon("Group User", "group-user"),
          soon("Menu Management", "menu-management"),
          soon("News Update", "news-update"),
        ],
      },
    ],
  },
  {
    label: "Website Settings",
    icon: "website",
    adminOnly: true,
    sections: [{ items: [soon("Email", "email"), soon("Social Media", "sosial-media"), soon("Maps", "maps"), soon("Module Website", "module-website")] }],
  },
];

export function findSoon(slug: string): string | undefined {
  for (const g of NAV) for (const s of g.sections ?? []) for (const i of s.items) if (i.href === `/segera/${slug}`) return i.label;
}
