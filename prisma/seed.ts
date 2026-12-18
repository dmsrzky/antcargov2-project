/**
 * Data DUMMY untuk mencoba sistem. Jalankan: `npm run db:seed`
 *
 * ⚠️ Script ini MENGHAPUS semua data lalu mengisi ulang. Jangan dijalankan
 * setelah data asli dimigrasi. (Ada pengaman: butuh SEED_CONFIRM=ya kalau
 * tabel AWB sudah berisi > 500 baris.)
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type AwbStatus, type MetodeBayar } from "../lib/generated/prisma/client";
import { hitungBiaya } from "../lib/pricing";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL! }) });

// RNG dengan seed tetap -> data dummy selalu sama tiap di-seed ulang
let s = 20261218;
const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
const between = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));

function ymd(d: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d).replaceAll("-", "");
}

async function main() {
  const existing = await prisma.awb.count();
  if (existing > 500 && process.env.SEED_CONFIRM !== "ya") {
    throw new Error(`Tabel AWB sudah berisi ${existing} baris. Seed dibatalkan supaya data asli tidak terhapus.`);
  }

  // Urutan hapus mengikuti foreign key
  await prisma.$transaction([
    prisma.paymentItem.deleteMany(),
    prisma.payment.deleteMany(),
    prisma.awb.deleteMany(),
    prisma.manifest.deleteMany(),
    prisma.customerPrice.deleteMany(),
    prisma.consignee.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.kodePos.deleteMany(),
    prisma.kelurahan.deleteMany(),
    prisma.kecamatan.deleteMany(),
    prisma.kabupaten.deleteMany(),
    prisma.provinsi.deleteMany(),
    prisma.groupArea.deleteMany(),
    prisma.layanan.deleteMany(),
    prisma.moda.deleteMany(),
    prisma.jenisKiriman.deleteMany(),
    prisma.billingType.deleteMany(),
    prisma.vehicle.deleteMany(),
    prisma.vehicleType.deleteMany(),
    prisma.staff.deleteMany(),
    prisma.counter.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  // ── Pengguna
  const adminPass = process.env.SEED_ADMIN_PASSWORD || randomBytes(6).toString("base64url");
  const operatorPass = process.env.SEED_OPERATOR_PASSWORD || randomBytes(6).toString("base64url");
  const admin = await prisma.user.create({
    data: { username: "admin", nama: "Admin ANT", role: "ADMIN", cabang: "Denpasar", passwordHash: await bcrypt.hash(adminPass, 10) },
  });
  const operators = await Promise.all(
    [
      ["jenni", "Jenni", "Denpasar"],
      ["rudi", "Rudi Hartono", "Jakarta"],
    ].map(async ([username, nama, cabang]) =>
      prisma.user.create({ data: { username, nama, cabang, role: "OPERATOR", passwordHash: await bcrypt.hash(operatorPass, 10) } }),
    ),
  );
  const users = [admin, ...operators];

  // ── Wilayah
  const bali = await prisma.groupArea.create({ data: { nama: "Bali Nusra" } });
  const jawa = await prisma.groupArea.create({ data: { nama: "Jawa" } });

  type KabDef = { nama: string; jenis: string; kec: { nama: string; kel: [string, string][] }[] };
  const wilayah: { prov: string; kode: string; group: number; kab: KabDef[] }[] = [
    {
      prov: "Bali", kode: "51", group: bali.id,
      kab: [
        { nama: "Denpasar", jenis: "Kota", kec: [
          { nama: "Denpasar Selatan", kel: [["Sanur", "80228"], ["Sidakarya", "80224"], ["Panjer", "80225"]] },
          { nama: "Denpasar Barat", kel: [["Pemecutan", "80119"], ["Padangsambian", "80117"]] },
        ] },
        { nama: "Badung", jenis: "Kabupaten", kec: [
          { nama: "Kuta", kel: [["Kuta", "80361"], ["Legian", "80361"]] },
          { nama: "Kuta Utara", kel: [["Canggu", "80351"]] },
        ] },
        { nama: "Gianyar", jenis: "Kabupaten", kec: [{ nama: "Ubud", kel: [["Ubud", "80571"]] }] },
        { nama: "Tabanan", jenis: "Kabupaten", kec: [{ nama: "Kediri", kel: [["Kediri", "82121"]] }] },
      ],
    },
    {
      prov: "Jawa Timur", kode: "35", group: jawa.id,
      kab: [
        { nama: "Surabaya", jenis: "Kota", kec: [
          { nama: "Gubeng", kel: [["Airlangga", "60286"], ["Gubeng", "60281"]] },
          { nama: "Tegalsari", kel: [["Keputran", "60265"]] },
        ] },
        { nama: "Sidoarjo", jenis: "Kabupaten", kec: [{ nama: "Waru", kel: [["Waru", "61256"]] }] },
        { nama: "Malang", jenis: "Kota", kec: [{ nama: "Klojen", kel: [["Kauman", "65119"]] }] },
      ],
    },
    {
      prov: "DKI Jakarta", kode: "31", group: jawa.id,
      kab: [
        { nama: "Jakarta Barat", jenis: "Kota", kec: [
          { nama: "Kebon Jeruk", kel: [["Kedoya Utara", "11520"]] },
          { nama: "Grogol Petamburan", kel: [["Tanjung Duren Utara", "11470"]] },
        ] },
        { nama: "Jakarta Selatan", jenis: "Kota", kec: [{ nama: "Kebayoran Baru", kel: [["Senayan", "12190"]] }] },
        { nama: "Jakarta Utara", jenis: "Kota", kec: [{ nama: "Penjaringan", kel: [["Pluit", "14450"]] }] },
      ],
    },
    {
      prov: "Jawa Barat", kode: "32", group: jawa.id,
      kab: [
        { nama: "Bekasi", jenis: "Kota", kec: [{ nama: "Bekasi Barat", kel: [["Kranji", "17135"]] }] },
        { nama: "Bogor", jenis: "Kota", kec: [{ nama: "Bogor Tengah", kel: [["Paledang", "16122"]] }] },
        { nama: "Bandung", jenis: "Kota", kec: [{ nama: "Coblong", kel: [["Dago", "40135"]] }] },
      ],
    },
  ];

  const kabByName: Record<string, { id: number; kec: { id: number; kel: { id: number; kodePos: string }[] }[] }> = {};
  for (const w of wilayah) {
    const prov = await prisma.provinsi.create({ data: { nama: w.prov, kode: w.kode, groupAreaId: w.group } });
    for (const k of w.kab) {
      const kab = await prisma.kabupaten.create({ data: { nama: k.nama, jenis: k.jenis, provinsiId: prov.id, branchGroup: w.prov === "Bali" ? "Bali" : "Jawa" } });
      kabByName[k.nama] = { id: kab.id, kec: [] };
      for (const kc of k.kec) {
        const kec = await prisma.kecamatan.create({ data: { nama: kc.nama, kabupatenId: kab.id } });
        const kels: { id: number; kodePos: string }[] = [];
        for (const [nama, kp] of kc.kel) {
          const kel = await prisma.kelurahan.create({ data: { nama, kecamatanId: kec.id } });
          await prisma.kodePos.create({ data: { kode: kp, kelurahanId: kel.id } });
          kels.push({ id: kel.id, kodePos: kp });
        }
        kabByName[k.nama].kec.push({ id: kec.id, kel: kels });
      }
    }
  }

  // ── Layanan
  const darat = await prisma.moda.create({ data: { nama: "DARAT", pembagi: 4000 } });
  const laut = await prisma.moda.create({ data: { nama: "LAUT", pembagi: 4000 } });
  const udara = await prisma.moda.create({ data: { nama: "UDARA", pembagi: 6000 } });
  const reguler = await prisma.layanan.create({ data: { nama: "Reguler", modaId: darat.id } });
  const express = await prisma.layanan.create({ data: { nama: "Express", modaId: udara.id } });
  await prisma.layanan.create({ data: { nama: "Cargo Laut", modaId: laut.id } });
  const doc = await prisma.jenisKiriman.create({ data: { nama: "DOC" } });
  const pac = await prisma.jenisKiriman.create({ data: { nama: "PAC" } });
  const bCash = await prisma.billingType.create({ data: { nama: "Cash" } });
  const bK14 = await prisma.billingType.create({ data: { nama: "Kredit 14 Hari" } });
  const bK30 = await prisma.billingType.create({ data: { nama: "Kredit 30 Hari" } });

  // ── SDM & armada
  const marketing = await Promise.all(
    [["Made Suarjana", "Denpasar"], ["Dewi Lestari", "Jakarta"], ["Agus Salim", "Surabaya"]].map(([nama, cabang]) =>
      prisma.staff.create({ data: { role: "MARKETING", nama, cabang, telp: `0812${between(10000000, 99999999)}` } }),
    ),
  );
  const drivers = await Promise.all(
    [["Ketut Arta", "Denpasar"], ["Wayan Sudira", "Denpasar"], ["Bambang", "Jakarta"], ["Slamet", "Surabaya"]].map(([nama, cabang]) =>
      prisma.staff.create({ data: { role: "DRIVER", nama, cabang, telp: `0813${between(10000000, 99999999)}` } }),
    ),
  );
  await Promise.all(
    [["Komang Yasa", "Denpasar"], ["Andi", "Jakarta"], ["Yusuf", "Surabaya"]].map(([nama, cabang]) =>
      prisma.staff.create({ data: { role: "COURIER", nama, cabang, telp: `0857${between(10000000, 99999999)}` } }),
    ),
  );
  const cdd = await prisma.vehicleType.create({ data: { nama: "CDD Box" } });
  const fuso = await prisma.vehicleType.create({ data: { nama: "Fuso" } });
  const pickup = await prisma.vehicleType.create({ data: { nama: "Pick Up" } });
  await prisma.vehicleType.create({ data: { nama: "Blind Van" } });
  const vehicles = await Promise.all(
    [
      ["DK 8123 AB", "CDD Denpasar 1", cdd.id, "Denpasar"],
      ["DK 9012 CD", "Fuso Denpasar", fuso.id, "Denpasar"],
      ["B 9876 GH", "CDD Jakarta", cdd.id, "Jakarta"],
      ["L 8456 EF", "Pick Up Surabaya", pickup.id, "Surabaya"],
    ].map(([nopol, nama, vt, cabang]) => prisma.vehicle.create({ data: { nopol: String(nopol), nama: String(nama), vehicleTypeId: Number(vt), cabang: String(cabang) } })),
  );

  // ── Customer (nama fiktif)
  const custDefs: [string, string, number, string][] = [
    ["PT Nusantara Logistik Mandiri", "Bekasi", bK30.id, "Jl. Sultan Agung No. 21"],
    ["PT Keramik Dewata Lestari", "Denpasar", bK30.id, "Jl. By Pass Ngurah Rai No. 88"],
    ["CV Anugerah Sentosa", "Surabaya", bK14.id, "Jl. Raya Gubeng No. 15"],
    ["Apotek Sehat Sentosa", "Jakarta Barat", bK14.id, "Jl. Panjang No. 7"],
    ["UD Sumber Rejeki", "Badung", bCash.id, "Jl. Raya Kuta No. 102"],
    ["Toko Bangunan Maju Jaya", "Denpasar", bCash.id, "Jl. Gatot Subroto Barat No. 45"],
    ["PT Wastra Bali Abadi", "Gianyar", bK30.id, "Jl. Raya Ubud No. 9"],
    ["CV Kopi Kintamani Jaya", "Denpasar", bK14.id, "Jl. Teuku Umar No. 60"],
    ["Pelanggan Umum Denpasar", "Denpasar", bCash.id, "-"],
  ];
  const customers = [];
  for (const [nama, kabName, billingTypeId, alamat] of custDefs) {
    const kab = kabByName[kabName];
    const kec = kab.kec[0];
    const kel = kec.kel[0];
    customers.push(
      await prisma.customer.create({
        data: {
          nama, alamat1: alamat, kabupatenId: kab.id, kecamatanId: kec.id, kelurahanId: kel.id, kodePos: kel.kodePos,
          telp: `0361${between(100000, 999999)}`, contactPerson: pick(["Bpk Hendra", "Ibu Sari", "Bpk Yoga", "Ibu Ratna"]),
          email: nama.toLowerCase().replace(/[^a-z]/g, "").slice(0, 14) + "@contoh.id",
          marketingId: pick(marketing).id, cabang: kabName === "Bekasi" || kabName === "Jakarta Barat" ? "Jakarta" : "Denpasar",
          termHari: billingTypeId === bK30.id ? 30 : billingTypeId === bK14.id ? 14 : 0, billingTypeId, waNotif: rnd() > 0.5,
        },
      }),
    );
  }

  const penerimaNama = ["Toko Anugerah", "Galeri Keramik Kemang", "Bpk Samuel", "Ibu Ani", "CV Mitra Usaha", "Hotel Sinar Pantai", "Resto Rasa Laut", "Bpk Yanto", "PT Sinar Abadi", "Toko Sumber Makmur"];
  const consignees = [];
  for (const c of customers) {
    for (let i = 0; i < 2; i++) {
      const kabName = pick(Object.keys(kabByName));
      const kab = kabByName[kabName];
      const kec = pick(kab.kec);
      const kel = pick(kec.kel);
      const prov = await prisma.kabupaten.findUniqueOrThrow({ where: { id: kab.id }, select: { provinsiId: true } });
      consignees.push(
        await prisma.consignee.create({
          data: {
            nama: pick(penerimaNama), alamat1: `Jl. ${pick(["Merdeka", "Diponegoro", "Sudirman", "Hayam Wuruk", "Imam Bonjol"])} No. ${between(1, 200)}`,
            provinsiId: prov.provinsiId, kabupatenId: kab.id, kecamatanId: kec.id, kelurahanId: kel.id, kodePos: kel.kodePos,
            telp: `0812${between(10000000, 99999999)}`, pic: pick(["Bpk Joko", "Ibu Maya", "Bpk Rian"]), customerId: c.id,
          },
        }),
      );
    }
  }

  // ── Tarif
  const rute: [string, string, number][] = [
    ["Denpasar", "Jakarta Barat", 6500], ["Jakarta Barat", "Denpasar", 6000], ["Denpasar", "Surabaya", 3500],
    ["Surabaya", "Denpasar", 3500], ["Bekasi", "Denpasar", 6200], ["Denpasar", "Bandung", 7000],
    ["Badung", "Jakarta Selatan", 6800], ["Gianyar", "Jakarta Utara", 7000],
  ];
  for (const c of customers) {
    for (const [a, t, harga] of rute) {
      await prisma.customerPrice.create({
        data: { customerId: c.id, layananId: reguler.id, modaId: darat.id, asalId: kabByName[a].id, tujuanId: kabByName[t].id, minKg: 10, hargaPerKg: harga, leadTime: "3-4 hari" },
      });
      if (rnd() > 0.6) {
        await prisma.customerPrice.create({
          data: { customerId: c.id, layananId: express.id, modaId: udara.id, asalId: kabByName[a].id, tujuanId: kabByName[t].id, minKg: 5, hargaPerKg: harga * 3, leadTime: "1-2 hari" },
        });
      }
    }
  }

  // ── AWB 6 bulan terakhir + manifest + payment
  const counters: Record<string, number> = {};
  const next = (prefix: string, d: Date) => {
    const k = `${prefix}-${ymd(d)}`;
    counters[k] = (counters[k] ?? 0) + 1;
    return counters[k];
  };
  const today = new Date();
  const isi = ["Parfum", "Alkes / farmasi", "Keramik tableware", "Kain tenun", "Sparepart motor", "Dokumen", "Kopi bubuk", "Barang campuran", "Bahan bangunan"];
  const metodeList: MetodeBayar[] = ["CASH", "KREDIT", "KREDIT", "TUNAI_TRANSFER", "COD", "KREDIT"];

  type Made = { id: number; tanggal: Date; status: AwbStatus; metode: MetodeBayar; customerId: number; grandTotal: number; asalId: number; tujuanId: number };
  const made: Made[] = [];
  const tarifs = await prisma.customerPrice.findMany({ where: { layananId: reguler.id } });

  const ruteUtama = new Set([`${kabByName["Denpasar"].id}-${kabByName["Jakarta Barat"].id}`, `${kabByName["Jakarta Barat"].id}-${kabByName["Denpasar"].id}`, `${kabByName["Denpasar"].id}-${kabByName["Surabaya"].id}`]);
  const tarifUtama = tarifs.filter((t) => ruteUtama.has(`${t.asalId}-${t.tujuanId}`));
  for (let i = 0; i < 320; i++) {
    const daysAgo = Math.floor(Math.pow(rnd(), 1.4) * 180);
    const tgl = new Date(today.getTime() - daysAgo * 86400000);
    tgl.setUTCHours(1 + between(0, 9), between(0, 59));
    const tarif = rnd() < 0.8 ? pick(tarifUtama) : pick(tarifs); // sebagian besar kiriman lewat rute utama
    const cust = customers.find((c) => c.id === tarif.customerId)!;
    const cons = consignees.filter((x) => x.customerId === cust.id);
    const penerima = pick(cons);
    const isDoc = rnd() < 0.12;
    const koli = isDoc ? 1 : between(1, 12);
    const beratAktual = isDoc ? 0.5 : Math.round(between(3, 260) + rnd() * 10) / 1;
    const dimensi = isDoc ? [] : Array.from({ length: Math.min(koli, 3) }, () => ({ p: between(20, 80), l: between(20, 60), t: between(15, 50) }));
    const biaya = {
      biayaHandling: rnd() > 0.7 ? 25000 : 0, biayaPacking: rnd() > 0.8 ? between(2, 8) * 10000 : 0, biayaAsuransi: 0, biayaLain: 0,
      diskonPersen: rnd() > 0.85 ? 5 : 0, ppnPersen: cust.billingTypeId === bK30.id ? 1.1 : 0,
    };
    const harga = hitungBiaya({ beratAktual, dimensi, pembagi: darat.pembagi, minKg: isDoc ? 1 : tarif.minKg, hargaPerKg: tarif.hargaPerKg, ...biaya });
    let status: AwbStatus;
    if (daysAgo > 10) status = rnd() > 0.04 ? "TERKIRIM" : "BATAL";
    else if (daysAgo > 5) status = pick(["TERKIRIM", "TIBA", "TERKIRIM"] as AwbStatus[]);
    else if (daysAgo > 2) status = pick(["BERANGKAT", "TIBA", "MANIFEST"] as AwbStatus[]);
    else status = pick(["ENTRY", "ENTRY", "MANIFEST"] as AwbStatus[]);
    const metode = cust.billingTypeId === bCash.id ? pick(["CASH", "TUNAI_TRANSFER", "COD"] as MetodeBayar[]) : pick(metodeList);
    const n = next("AWB", tgl);
    const awb = await prisma.awb.create({
      data: {
        noAwb: `${ymd(tgl)}${String(n).padStart(4, "0")}`, noDo: rnd() > 0.6 ? `DO-${between(10000, 99999)}` : null, tanggal: tgl, status, metodeBayar: metode,
        asalId: tarif.asalId, tujuanId: tarif.tujuanId, layananId: reguler.id, modaId: darat.id, jenisKirimanId: isDoc ? doc.id : pac.id,
        isiBarang: isDoc ? "Dokumen" : pick(isi),
        customerId: cust.id, pengirimNama: cust.nama, pengirimAlamat: cust.alamat1, pengirimTelp: cust.telp,
        consigneeId: penerima.id, penerimaNama: penerima.nama, penerimaAlamat: penerima.alamat1, penerimaTelp: penerima.telp, penerimaPic: penerima.pic,
        koli, dimensi, beratAktual, beratVolume: harga.beratVolume, beratTagih: harga.beratTagih, hargaPerKg: tarif.hargaPerKg,
        biayaKirim: harga.biayaKirim, ...biaya, grandTotal: harga.grandTotal,
        diterimaOleh: status === "TERKIRIM" ? penerima.pic : null,
        diterimaAt: status === "TERKIRIM" ? new Date(tgl.getTime() + between(2, 5) * 86400000) : null,
        batalAlasan: status === "BATAL" ? "Pengirim membatalkan pengiriman" : null,
        createdById: pick(users).id,
      },
    });
    made.push({ id: awb.id, tanggal: tgl, status, metode, customerId: cust.id, grandTotal: harga.grandTotal, asalId: tarif.asalId, tujuanId: tarif.tujuanId });
  }

  // Manifest: kelompokkan AWB (selain ENTRY & BATAL) per rute per hari
  const groups = new Map<string, Made[]>();
  for (const a of made.filter((x) => x.status !== "ENTRY" && x.status !== "BATAL")) {
    const k = `${Math.floor(a.tanggal.getTime() / (7 * 86400000))}|${a.asalId}|${a.tujuanId}`; // satu truk per rute per minggu
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  for (const [k, list] of groups) {
    const [, asalId, tujuanId] = k.split("|").map(Number);
    const tgl = list.reduce((m, a) => (a.tanggal > m ? a.tanggal : m), list[0].tanggal);
    const allArrived = list.every((a) => a.status === "TIBA" || a.status === "TERKIRIM");
    const anyMoving = list.some((a) => a.status === "BERANGKAT");
    const status = allArrived ? "TIBA" : anyMoving ? "BERANGKAT" : "DISIAPKAN";
    // AWB dalam satu manifest harus satu status perjalanan — samakan
    if (status === "BERANGKAT") for (const a of list) a.status = "BERANGKAT";
    if (status === "DISIAPKAN") for (const a of list) a.status = "MANIFEST";
    const m = await prisma.manifest.create({
      data: {
        noManifest: `MNF-${ymd(tgl)}-${String(next("MNF", tgl)).padStart(3, "0")}`, tanggal: tgl, status, asalId, tujuanId,
        modaId: darat.id, vehicleId: pick(vehicles).id, driverId: pick(drivers).id, createdById: admin.id,
        berangkatAt: status !== "DISIAPKAN" ? new Date(tgl.getTime() + 6 * 3600000) : null,
        tibaAt: status === "TIBA" ? new Date(tgl.getTime() + 3 * 86400000) : null,
      },
    });
    for (const a of list) {
      await prisma.awb.update({ where: { id: a.id }, data: { manifestId: m.id, status: a.status } });
    }
  }

  // Payment: cash/transfer lunas di hari yang sama; COD lunas setelah terkirim;
  // kredit dibayar per customer per bulan (untuk bulan-bulan yang sudah lewat)
  const payable = made.filter((a) => a.status !== "BATAL");
  const createPayment = async (tgl: Date, metode: MetodeBayar, customerId: number, list: Made[], batal = false) => {
    const jumlah = list.reduce((sum, a) => sum + a.grandTotal, 0);
    await prisma.payment.create({
      data: {
        noPayment: `PAY-${ymd(tgl)}-${String(next("PAY", tgl)).padStart(3, "0")}`, tanggal: tgl, metode, customerId, jumlah,
        bankNama: metode === "CASH" ? null : pick(["BCA", "Mandiri", "BRI", "BPD Bali"]),
        noReferensi: metode === "CASH" ? null : `TRF${between(100000, 999999)}`,
        status: batal ? "BATAL" : "AKTIF", batalAlasan: batal ? "Salah input nominal, dibuat ulang" : null,
        batalAt: batal ? new Date(tgl.getTime() + 3600000) : null, batalById: batal ? admin.id : null,
        createdById: pick(users).id,
        items: { create: list.map((a) => ({ awbId: a.id, jumlah: a.grandTotal })) },
      },
    });
  };
  for (const a of payable.filter((x) => x.metode === "CASH" || x.metode === "TUNAI_TRANSFER")) {
    if (rnd() < 0.05) await createPayment(a.tanggal, a.metode, a.customerId, [a], true);
    await createPayment(a.tanggal, a.metode, a.customerId, [a]);
  }
  for (const a of payable.filter((x) => x.metode === "COD" && x.status === "TERKIRIM")) {
    await createPayment(new Date(a.tanggal.getTime() + 3 * 86400000), "COD", a.customerId, [a]);
  }
  const kredit = payable.filter((x) => x.metode === "KREDIT");
  const byCustMonth = new Map<string, Made[]>();
  for (const a of kredit) {
    const monthsAgo = (today.getFullYear() - a.tanggal.getFullYear()) * 12 + today.getMonth() - a.tanggal.getMonth();
    if (monthsAgo < 1) continue; // bulan berjalan belum ditagih
    const k = `${a.customerId}|${a.tanggal.getFullYear()}-${a.tanggal.getMonth()}`;
    byCustMonth.set(k, [...(byCustMonth.get(k) ?? []), a]);
  }
  for (const [k, list] of byCustMonth) {
    if (rnd() < 0.2) continue; // sebagian masih piutang
    const customerId = Number(k.split("|")[0]);
    const last = list.reduce((m, a) => (a.tanggal > m ? a.tanggal : m), list[0].tanggal);
    const tgl = new Date(Math.min(last.getTime() + 30 * 86400000, today.getTime() - 86400000));
    await createPayment(tgl, "KREDIT", customerId, list);
  }

  await prisma.counter.createMany({ data: Object.entries(counters).map(([key, value]) => ({ key, value })) });

  console.log("\n✔ Data dummy terisi.");
  console.log(`  AWB: ${await prisma.awb.count()}, manifest: ${await prisma.manifest.count()}, payment: ${await prisma.payment.count()}`);
  console.log("\n  Login:");
  console.log(`    admin  / ${adminPass}   (ADMIN)`);
  console.log(`    jenni  / ${operatorPass}   (OPERATOR)`);
  console.log(`    rudi   / ${operatorPass}   (OPERATOR)`);
  if (!process.env.SEED_ADMIN_PASSWORD) console.log("  (password acak — simpan sekarang, atau set SEED_ADMIN_PASSWORD di .env)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
