"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Info } from "lucide-react";
import { saveAwb, cariTarif, detailConsignee, detailCustomer } from "@/lib/actions/awb";
import { hitungBiaya, type Dimensi } from "@/lib/pricing";
import { METODE_BAYAR, rupiah, angka } from "@/lib/format";
import { Field, FormSection, inputCls } from "@/components/ui/form";
import { btn } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import RelationSelect from "./RelationSelect";
import type { Option } from "@/lib/master/types";

type Sel = { id: number | null; label: string };
const none: Sel = { id: null, label: "" };
const sel = (o: Option | null): Sel => (o ? { id: o.id, label: o.label } : none);

export type AwbInitial = {
  noAwb: string;
  tanggal: string;
  noDo: string;
  metodeBayar: string;
  customer: Sel;
  pengirimNama: string;
  pengirimAlamat: string;
  pengirimTelp: string;
  consignee: Sel;
  penerimaNama: string;
  penerimaAlamat: string;
  penerimaTelp: string;
  penerimaPic: string;
  asal: Sel;
  tujuan: Sel;
  layanan: Sel;
  moda: Sel & { pembagi?: number };
  jenisKiriman: Sel;
  isiBarang: string;
  keterangan: string;
  koli: number;
  beratAktual: number;
  dimensi: Dimensi[];
  hargaManual: boolean;
  hargaPerKg: number;
  biayaKirim: number;
  biayaHandling: number;
  biayaPacking: number;
  biayaAsuransi: number;
  biayaLain: number;
  diskonPersen: number;
  ppnPersen: number;
};

const num = (v: string) => {
  const n = parseFloat(v.replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
const intDigits = (v: string) => parseInt(v.replace(/\D/g, "") || "0", 10);

function MoneyInput({ name, value, onChange, disabled }: { name: string; value: number; onChange: (n: number) => void; disabled?: boolean }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[12.5px] text-ink-3">Rp</span>
      <input
        name={name}
        inputMode="numeric"
        disabled={disabled}
        value={value ? new Intl.NumberFormat("id-ID").format(value) : ""}
        onChange={(e) => onChange(intDigits(e.target.value))}
        placeholder="0"
        className={cn(inputCls, "num pl-9 text-right")}
      />
    </div>
  );
}

export default function AwbForm({ id, initial, pembagiDefault }: { id: number | null; initial: AwbInitial; pembagiDefault: number }) {
  const [state, action, pending] = useActionState(saveAwb.bind(null, id), null);
  const e = state?.fieldErrors ?? {};

  const [noManual, setNoManual] = useState(Boolean(id));
  const [f, setF] = useState(initial);
  const set = <K extends keyof AwbInitial>(k: K, v: AwbInitial[K]) => setF((s) => ({ ...s, [k]: v }));
  const [pembagi, setPembagi] = useState(initial.moda.pembagi ?? pembagiDefault);
  const [tarif, setTarif] = useState<{ minKg: number; hargaPerKg: number; leadTime: string | null } | null | "loading">(null);

  // Cari tarif tiap kali customer/layanan/moda/rute berubah
  useEffect(() => {
    let alive = true;
    const p = { customerId: f.customer.id, layananId: f.layanan.id, modaId: f.moda.id, asalId: f.asal.id, tujuanId: f.tujuan.id };
    if (!p.customerId || !p.layananId || !p.modaId || !p.asalId || !p.tujuanId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTarif(null);
      return;
    }
    setTarif("loading");
    cariTarif(p).then((t) => alive && setTarif(t));
    return () => { alive = false; };
  }, [f.customer.id, f.layanan.id, f.moda.id, f.asal.id, f.tujuan.id]);

  const tarifOk = tarif && tarif !== "loading" ? tarif : null;
  const hargaPerKg = f.hargaManual ? f.hargaPerKg : tarifOk?.hargaPerKg ?? 0;
  const hasil = useMemo(
    () =>
      hitungBiaya({
        beratAktual: f.beratAktual, dimensi: f.dimensi, pembagi, minKg: tarifOk?.minKg ?? 0, hargaPerKg,
        biayaHandling: f.biayaHandling, biayaPacking: f.biayaPacking, biayaAsuransi: f.biayaAsuransi, biayaLain: f.biayaLain,
        diskonPersen: f.diskonPersen, ppnPersen: f.ppnPersen,
        biayaKirimManual: f.hargaManual && f.biayaKirim > 0 ? f.biayaKirim : null,
      }),
    [f, pembagi, tarifOk, hargaPerKg],
  );

  async function onCustomer(o: Option | null) {
    setF((s) => ({ ...s, customer: sel(o), consignee: none }));
    if (!o) return;
    const c = await detailCustomer(o.id);
    if (c) setF((s) => ({ ...s, pengirimNama: c.nama, pengirimAlamat: c.alamat, pengirimTelp: c.telp }));
  }
  async function onConsignee(o: Option | null) {
    set("consignee", sel(o));
    if (!o) return;
    const c = await detailConsignee(o.id);
    if (c) setF((s) => ({ ...s, penerimaNama: c.nama, penerimaAlamat: c.alamat, penerimaTelp: c.telp, penerimaPic: c.pic, tujuan: c.tujuan ?? s.tujuan }));
  }

  const dimRows = f.dimensi;
  const setDim = (i: number, k: keyof Dimensi, v: number) =>
    set("dimensi", dimRows.map((d, j) => (j === i ? { ...d, [k]: v } : d)));

  return (
    <form action={action} className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <FormSection title="Resi">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="No. AWB" error={e.noAwb} hint={noManual ? "Isi sesuai resi fisik" : "Dibuat otomatis saat disimpan"}>
              <input
                name="noAwb"
                value={noManual ? f.noAwb : ""}
                onChange={(ev) => set("noAwb", ev.target.value.toUpperCase())}
                disabled={!noManual}
                placeholder={noManual ? "" : "Otomatis"}
                className={cn(inputCls, "awb-no", e.noAwb && "border-stop")}
              />
            </Field>
            <label className="flex items-center gap-2 self-center pt-5 text-[13px] font-medium text-ink-2">
              <input type="checkbox" name="noManual" checked={noManual} onChange={(ev) => setNoManual(ev.target.checked)} className="size-4 accent-asphalt" />
              Pakai nomor resi fisik
            </label>
            <Field label="Tanggal" required error={e.tanggal}>
              <input type="date" name="tanggal" value={f.tanggal} onChange={(ev) => set("tanggal", ev.target.value)} className={inputCls} />
            </Field>
            <Field label="No. DO">
              <input name="noDo" value={f.noDo} onChange={(ev) => set("noDo", ev.target.value)} className={inputCls} />
            </Field>
          </div>
          <div className="mt-4">
            <span className="mb-1.5 block text-[12.5px] font-semibold text-ink-2">Pembayaran <span className="text-stop">*</span></span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.entries(METODE_BAYAR).map(([k, label]) => (
                <label key={k} className={cn(
                  "flex h-11 cursor-pointer items-center justify-center rounded-[10px] border text-[13.5px] font-semibold transition",
                  f.metodeBayar === k ? "border-asphalt bg-asphalt text-white" : "border-line bg-surface text-ink-2 hover:border-line-strong",
                )}>
                  <input type="radio" name="metodeBayar" value={k} checked={f.metodeBayar === k} onChange={() => set("metodeBayar", k)} className="sr-only" />
                  {label}
                </label>
              ))}
            </div>
            {e.metodeBayar && <p className="mt-1 text-[12px] font-medium text-stop">{e.metodeBayar}</p>}
          </div>
        </FormSection>

        <div className="grid gap-5 lg:grid-cols-2">
          <FormSection title="Pengirim" desc="Pilih customer terdaftar, atau kosongkan untuk pelanggan umum.">
            <div className="space-y-4">
              <Field label="Customer">
                <RelationSelect name="customerId" entity="customer" value={f.customer.id} label={f.customer.label} onChange={onCustomer} placeholder="Pelanggan umum" />
              </Field>
              <Field label="Nama pengirim" required error={e.pengirimNama}>
                <input name="pengirimNama" value={f.pengirimNama} onChange={(ev) => set("pengirimNama", ev.target.value)} className={cn(inputCls, e.pengirimNama && "border-stop")} />
              </Field>
              <Field label="Alamat">
                <input name="pengirimAlamat" value={f.pengirimAlamat} onChange={(ev) => set("pengirimAlamat", ev.target.value)} className={inputCls} />
              </Field>
              <Field label="Telepon">
                <input name="pengirimTelp" type="tel" value={f.pengirimTelp} onChange={(ev) => set("pengirimTelp", ev.target.value)} className={inputCls} />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Penerima" desc={f.customer.id ? "Pilih dari daftar consignee customer ini, atau ketik manual." : "Ketik data penerima."}>
            <div className="space-y-4">
              {f.customer.id && (
                <Field label="Consignee">
                  <RelationSelect name="consigneeId" entity="consignee" value={f.consignee.id} label={f.consignee.label} onChange={onConsignee}
                    parent={{ field: "customerId", value: f.customer.id }} placeholder="Ketik manual" />
                </Field>
              )}
              <Field label="Nama penerima" required error={e.penerimaNama}>
                <input name="penerimaNama" value={f.penerimaNama} onChange={(ev) => set("penerimaNama", ev.target.value)} className={cn(inputCls, e.penerimaNama && "border-stop")} />
              </Field>
              <Field label="Alamat">
                <input name="penerimaAlamat" value={f.penerimaAlamat} onChange={(ev) => set("penerimaAlamat", ev.target.value)} className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Telepon">
                  <input name="penerimaTelp" type="tel" value={f.penerimaTelp} onChange={(ev) => set("penerimaTelp", ev.target.value)} className={inputCls} />
                </Field>
                <Field label="PIC">
                  <input name="penerimaPic" value={f.penerimaPic} onChange={(ev) => set("penerimaPic", ev.target.value)} className={inputCls} />
                </Field>
              </div>
            </div>
          </FormSection>
        </div>

        <FormSection title="Rute & layanan">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kota asal" required error={e.asalId}>
              <RelationSelect name="asalId" entity="kabupaten" value={f.asal.id} label={f.asal.label} invalid={!!e.asalId} onChange={(o) => set("asal", sel(o))} />
            </Field>
            <Field label="Kota tujuan" required error={e.tujuanId}>
              <RelationSelect name="tujuanId" entity="kabupaten" value={f.tujuan.id} label={f.tujuan.label} invalid={!!e.tujuanId} onChange={(o) => set("tujuan", sel(o))} />
            </Field>
            <Field label="Layanan">
              <RelationSelect name="layananId" entity="layanan" value={f.layanan.id} label={f.layanan.label}
                onChange={(o) => set("layanan", sel(o))} />
            </Field>
            <Field label="Via moda" hint={`Pembagi volume: ${angka(pembagi)}`}>
              <RelationSelect name="modaId" entity="moda" value={f.moda.id} label={f.moda.label}
                onChange={(o) => { set("moda", sel(o)); setPembagi(Number(o?.meta?.pembagi) || pembagiDefault); }} />
            </Field>
            <Field label="DOC / PAC">
              <RelationSelect name="jenisKirimanId" entity="jenis-kiriman" value={f.jenisKiriman.id} label={f.jenisKiriman.label} onChange={(o) => set("jenisKiriman", sel(o))} />
            </Field>
            <Field label="Isi barang">
              <input name="isiBarang" value={f.isiBarang} onChange={(ev) => set("isiBarang", ev.target.value)} className={inputCls} placeholder="Mis. sparepart motor" />
            </Field>
            <Field label="Keterangan" className="sm:col-span-2">
              <input name="keterangan" value={f.keterangan} onChange={(ev) => set("keterangan", ev.target.value)} className={inputCls} />
            </Field>
          </div>
        </FormSection>

        <FormSection title="Barang" desc="Berat volume dihitung dari dimensi tiap koli (boleh dikosongkan).">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Koli" error={e.koli}>
              <input name="koli" inputMode="numeric" value={f.koli || ""} onChange={(ev) => set("koli", intDigits(ev.target.value))} className={cn(inputCls, "num")} />
            </Field>
            <Field label="Berat aktual (kg)">
              <input name="beratAktual" inputMode="decimal" defaultValue={f.beratAktual || ""} onChange={(ev) => set("beratAktual", num(ev.target.value))} className={cn(inputCls, "num")} />
            </Field>
            <Field label="Berat volume (kg)">
              <input readOnly value={angka(hasil.beratVolume, 2)} className={cn(inputCls, "num")} />
            </Field>
          </div>
          <input type="hidden" name="dimensi" value={JSON.stringify(dimRows)} />
          <div className="mt-4 space-y-2">
            {dimRows.map((d, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-[12px] font-semibold text-ink-3">Koli {i + 1}</span>
                {(["p", "l", "t"] as const).map((k) => (
                  <input key={k} inputMode="decimal" aria-label={`${k.toUpperCase()} koli ${i + 1}`} placeholder={k === "p" ? "P cm" : k === "l" ? "L cm" : "T cm"}
                    defaultValue={d[k] || ""} onChange={(ev) => setDim(i, k, num(ev.target.value))} className={cn(inputCls, "num min-w-0")} />
                ))}
                <button type="button" onClick={() => set("dimensi", dimRows.filter((_, j) => j !== i))} className={btn("ghost", "sm", "shrink-0")} aria-label="Hapus baris">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => set("dimensi", [...dimRows, { p: 0, l: 0, t: 0 }])} className={btn("outline", "sm")}>
              <Plus size={14} /> Tambah dimensi koli
            </button>
          </div>
        </FormSection>

        <FormSection title="Biaya">
          <div className={cn(
            "mb-4 flex items-start gap-2.5 rounded-xl px-4 py-3 text-[13px]",
            tarifOk ? "bg-go-soft text-go" : "bg-wait-soft text-wait",
          )}>
            <Info size={16} className="mt-px shrink-0" />
            <span>
              {tarif === "loading"
                ? "Mencari tarif…"
                : tarifOk
                  ? <>Tarif customer: <b>{rupiah(tarifOk.hargaPerKg)}/kg</b>, minimal {angka(tarifOk.minKg, 1)} kg{tarifOk.leadTime ? ` · ${tarifOk.leadTime}` : ""}.</>
                  : f.customer.id && f.layanan.id && f.moda.id && f.asal.id && f.tujuan.id
                    ? <>Belum ada tarif untuk kombinasi ini. Isi harga manual, atau <Link className="font-semibold underline" href={`/master/customer/${f.customer.id}/tarif`} target="_blank">tambahkan tarifnya</Link>.</>
                    : "Tarif otomatis muncul setelah customer, rute, layanan, dan moda dipilih."}
            </span>
          </div>
          <label className="mb-4 flex items-center gap-2 text-[13px] font-medium text-ink-2">
            <input type="checkbox" name="hargaManual" checked={f.hargaManual} onChange={(ev) => set("hargaManual", ev.target.checked)} className="size-4 accent-asphalt" />
            Isi harga manual (abaikan tarif)
          </label>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Harga / kg">
              <MoneyInput name="hargaPerKg" value={f.hargaManual ? f.hargaPerKg : hargaPerKg} onChange={(n) => set("hargaPerKg", n)} disabled={!f.hargaManual} />
            </Field>
            <Field label="Biaya kirim" hint={f.hargaManual ? "Kosongkan = berat tagih × harga/kg" : `${angka(hasil.beratTagih)} kg × ${rupiah(hargaPerKg)}`}>
              {f.hargaManual ? (
                <MoneyInput name="biayaKirimManual" value={f.biayaKirim} onChange={(n) => set("biayaKirim", n)} />
              ) : (
                <MoneyInput name="_biayaKirim" value={hasil.biayaKirim} onChange={() => {}} disabled />
              )}
            </Field>
            <Field label="Biaya handling"><MoneyInput name="biayaHandling" value={f.biayaHandling} onChange={(n) => set("biayaHandling", n)} /></Field>
            <Field label="Biaya packing"><MoneyInput name="biayaPacking" value={f.biayaPacking} onChange={(n) => set("biayaPacking", n)} /></Field>
            <Field label="Biaya asuransi"><MoneyInput name="biayaAsuransi" value={f.biayaAsuransi} onChange={(n) => set("biayaAsuransi", n)} /></Field>
            <Field label="Biaya lain"><MoneyInput name="biayaLain" value={f.biayaLain} onChange={(n) => set("biayaLain", n)} /></Field>
            <Field label="Diskon (%)" hint="Dari biaya kirim">
              <input name="diskonPersen" inputMode="decimal" defaultValue={f.diskonPersen || ""} onChange={(ev) => set("diskonPersen", num(ev.target.value))} className={cn(inputCls, "num")} />
            </Field>
            <Field label="PPN (%)">
              <input name="ppnPersen" inputMode="decimal" defaultValue={f.ppnPersen || ""} onChange={(ev) => set("ppnPersen", num(ev.target.value))} className={cn(inputCls, "num")} />
            </Field>
          </div>
        </FormSection>
      </div>

      {/* Ringkasan ala label resi */}
      <aside className="xl:sticky xl:top-6 xl:self-start">
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-sm">
          <div className="tape h-2" />
          <div className="px-5 pb-4 pt-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Ringkasan resi</p>
            <p className="awb-no mt-1 text-[20px]">{noManual && f.noAwb ? f.noAwb : id ? f.noAwb : "AWB baru"}</p>
            <p className="mt-2 text-[13px] font-semibold leading-snug">
              {f.asal.label ? f.asal.label.split(" — ")[0] : "Asal"} <span className="text-kraft">→</span> {f.tujuan.label ? f.tujuan.label.split(" — ")[0] : "Tujuan"}
            </p>
            <p className="text-[12.5px] text-ink-3">{f.penerimaNama || "Penerima belum diisi"}</p>
          </div>
          <div className="perforation mx-5" />
          <dl className="space-y-2 px-5 py-4 text-[13px]">
            <Row k="Koli" v={angka(f.koli)} />
            <Row k="Berat tagih" v={`${angka(hasil.beratTagih)} kg`} />
            <Row k="Biaya kirim" v={rupiah(hasil.biayaKirim)} />
            {hasil.diskon > 0 && <Row k="Diskon" v={`− ${rupiah(hasil.diskon)}`} />}
            {f.biayaHandling + f.biayaPacking + f.biayaAsuransi + f.biayaLain > 0 && (
              <Row k="Biaya tambahan" v={rupiah(f.biayaHandling + f.biayaPacking + f.biayaAsuransi + f.biayaLain)} />
            )}
            {hasil.ppn > 0 && <Row k="PPN" v={rupiah(hasil.ppn)} />}
          </dl>
          <div className="flex items-end justify-between bg-asphalt px-5 py-4 text-white">
            <span className="text-[12px] font-semibold uppercase tracking-wide text-white/60">Grand total</span>
            <span className="num font-display text-[24px] font-bold text-ant">{rupiah(hasil.grandTotal)}</span>
          </div>
        </div>
        {state && !state.ok && (
          <p role="alert" className="mt-3 rounded-xl bg-stop-soft px-4 py-3 text-[13px] font-medium text-stop">{state.message}</p>
        )}
        <div className="mt-3 flex gap-2">
          <Link href={id ? `/transaksi/awb/${id}` : "/transaksi/awb"} className={btn("outline", "lg", "flex-1")}>Batal</Link>
          <button disabled={pending} className={btn("primary", "lg", "flex-[2]")}>{pending ? "Menyimpan…" : id ? "Simpan perubahan" : "Simpan AWB"}</button>
        </div>
        <p className="mt-2 text-[11.5px] text-ink-3">Total dihitung ulang di server saat disimpan.</p>
      </aside>
    </form>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-3">{k}</dt>
      <dd className="num font-semibold">{v}</dd>
    </div>
  );
}
