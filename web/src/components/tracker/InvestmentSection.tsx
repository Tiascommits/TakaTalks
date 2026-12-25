"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { cleanNumberText, fmtTaka } from "@/lib/format";
import { NumberField } from "@/components/ui/fields";
import { INSTRUMENT_LABELS, INSTRUMENT_LABELS_EN, type InstrumentType, type InvestmentEntryDTO } from "./types";
import { useLanguage } from "@/lib/i18n";
import { MAX_AMOUNT_TAKA, MAX_LABEL_LENGTH, MAX_RATE_PCT, MAX_TERM_MONTHS } from "@/lib/tracker/limits";
import { summarizePortfolio, type InvestmentProjection, type PortfolioSummary } from "@/lib/tracker/projection";

const INSTRUMENTS = Object.keys(INSTRUMENT_LABELS) as InstrumentType[];

export function InvestmentSection({
  entries,
  onAdd,
  onDelete,
}: {
  entries: InvestmentEntryDTO[];
  onAdd: (e: {
    label: string;
    instrumentType: InstrumentType;
    principalAmount: number;
    startDate: string;
    termMonths: number;
    expectedRatePct: number;
  }) => Promise<{ en: string; bn: string } | null>;
  onDelete: (id: string) => Promise<void>;
}) {
  const { t } = useLanguage();
  const [label, setLabel] = useState("");
  const [instrumentType, setInstrumentType] = useState<InstrumentType>("SANCHAYPATRA");
  const [principal, setPrincipal] = useState(0);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [termMonths, setTermMonths] = useState("12");
  const [rate, setRate] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const summary = summarizePortfolio(entries);
  const projectionById = new Map(summary.projections.map((p) => [p.id, p]));
  const labelId = useId();
  const instrumentId = useId();
  const startDateId = useId();
  const termId = useId();
  const rateId = useId();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const t2 = parseInt(termMonths, 10);
    const r = parseFloat(rate) || 0;

    if (!label.trim()) {
      setError(t("Give it a label.", "একটি লেবেল দিন।"));
      return;
    }
    if (label.trim().length > MAX_LABEL_LENGTH) {
      setError(t(`Label can be at most ${MAX_LABEL_LENGTH} characters.`, `লেবেল সর্বোচ্চ ${MAX_LABEL_LENGTH} অক্ষরের হতে পারবে।`));
      return;
    }
    if (!Number.isFinite(principal) || principal <= 0) {
      setError(t("Principal amount must be greater than zero.", "আসল পরিমাণ অবশ্যই শূন্যের চেয়ে বড় হতে হবে।"));
      return;
    }
    if (principal > MAX_AMOUNT_TAKA) {
      setError(t(`Principal can be at most ${fmtTaka(MAX_AMOUNT_TAKA)}.`, `আসল সর্বোচ্চ ${fmtTaka(MAX_AMOUNT_TAKA)} হতে পারবে।`));
      return;
    }
    if (!Number.isInteger(t2) || t2 <= 0) {
      setError(t("Term must be a positive whole number (months).", "মেয়াদ অবশ্যই একটা ধনাত্মক পূর্ণসংখ্যা (মাস) হতে হবে।"));
      return;
    }
    if (t2 > MAX_TERM_MONTHS) {
      setError(t(`Term can be at most ${MAX_TERM_MONTHS} months.`, `মেয়াদ সর্বোচ্চ ${MAX_TERM_MONTHS} মাস হতে পারবে।`));
      return;
    }
    if (r < 0) {
      setError(t("Rate can't be negative.", "রেট ঋণাত্মক হতে পারে না।"));
      return;
    }
    if (r > MAX_RATE_PCT) {
      setError(t(`Rate can be at most ${MAX_RATE_PCT}%.`, `রেট সর্বোচ্চ ${MAX_RATE_PCT}% হতে পারবে।`));
      return;
    }

    setSubmitting(true);
    const saveError = await onAdd({
      label: label.trim(),
      instrumentType,
      principalAmount: principal,
      startDate,
      termMonths: t2,
      expectedRatePct: r,
    });
    setSubmitting(false);
    if (saveError) {
      setError(t(saveError.en, saveError.bn));
      return;
    }
    setLabel("");
    setPrincipal(0);
    setRate("");
  }

  return (
    <section className="bg-card border border-line p-5">
      <h2 className="font-serif font-semibold text-lg text-green-deep mb-3 pb-2 border-b-2 border-green">
        {t("Investments", "বিনিয়োগ")}
      </h2>

      {entries.length === 0 ? (
        <p className="text-sm text-muted mb-4">{t("No investments added yet.", "এখনো কোনো বিনিয়োগ যোগ করেননি।")}</p>
      ) : (
        <>
        {summary.count > 0 && <PortfolioSummaryCard summary={summary} t={t} />}
        <ul className="mb-4 divide-y divide-line">
          {entries.map((e) => (
            <li key={e.id} className="flex justify-between items-center py-2 text-sm">
              <div>
                <span className="font-medium">{e.label}</span>{" "}
                <span className="text-muted text-xs">
                  ({t(INSTRUMENT_LABELS_EN[e.instrumentType], INSTRUMENT_LABELS[e.instrumentType])},{" "}
                  {t("matures", "মেয়াদ")}{" "}
                  {new Date(e.maturityDate).toLocaleDateString("en-GB")})
                </span>
                {e.payoutConfirmed && (
                  <span className="ml-2 text-[11px] text-green-deep font-semibold">
                    {t(
                      `✓ Payout confirmed (${fmtTaka(e.payoutAmount ?? 0)})`,
                      `✓ পেমেন্ট নিশ্চিত হয়েছে (${fmtTaka(e.payoutAmount ?? 0)})`
                    )}
                  </span>
                )}
                <ProfitLine projection={projectionById.get(e.id)} t={t} />
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono">{fmtTaka(e.principalAmount)}</span>
                {confirmDeleteId === e.id ? (
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-muted">{t("Delete?", "মুছে ফেলবে?")}</span>
                    <button
                      onClick={() => {
                        setConfirmDeleteId(null);
                        onDelete(e.id);
                      }}
                      className="text-red text-xs font-semibold hover:underline"
                    >
                      {t("Yes", "হ্যাঁ")}
                    </button>
                    <button
                      onClick={() => setConfirmDeleteId(null)}
                      className="text-xs text-muted hover:underline"
                    >
                      {t("Cancel", "বাতিল")}
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(e.id)}
                    className="text-red text-xs hover:underline"
                  >
                    {t("Delete", "মুছুন")}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
        </>
      )}

      {error && (
        <p role="alert" className="text-xs text-red mb-2">
          {error}
        </p>
      )}
      <form onSubmit={submit} className="grid grid-cols-2 sm:grid-cols-3 gap-2 items-end">
        <div>
          <label htmlFor={labelId} className="block text-xs text-[#555] mb-1">
            {t("Label", "লেবেল")}
          </label>
          <input
            id={labelId}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="w-full px-2.5 py-2 border border-line bg-[#FCFBF8] text-sm"
            placeholder={t("e.g. Sonali Bank FDR", "যেমন: সোনালী ব্যাংক FDR")}
          />
        </div>
        <div>
          <label htmlFor={instrumentId} className="block text-xs text-[#555] mb-1">
            {t("Type", "ধরন")}
          </label>
          <select
            id={instrumentId}
            value={instrumentType}
            onChange={(e) => setInstrumentType(e.target.value as InstrumentType)}
            className="w-full px-2.5 py-2 border border-line bg-[#FCFBF8] text-sm"
          >
            {INSTRUMENTS.map((i) => (
              <option key={i} value={i}>
                {t(INSTRUMENT_LABELS_EN[i], INSTRUMENT_LABELS[i])}
              </option>
            ))}
          </select>
        </div>
        <NumberField label={t("Principal (৳)", "আসল (৳)")} value={principal} onChange={setPrincipal} />
        <div>
          <label htmlFor={startDateId} className="block text-xs text-[#555] mb-1">
            {t("Start date", "শুরুর তারিখ")}
          </label>
          <input
            id={startDateId}
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full px-2.5 py-2 border border-line bg-[#FCFBF8] text-sm"
          />
        </div>
        <div>
          <label htmlFor={termId} className="block text-xs text-[#555] mb-1">
            {t("Term (months)", "মেয়াদ (মাস)")}
          </label>
          <input
            id={termId}
            type="text"
            inputMode="numeric"
            value={termMonths}
            onChange={(e) => setTermMonths(cleanNumberText(e.target.value))}
            className="w-full px-2.5 py-2 border border-line bg-[#FCFBF8] text-sm"
          />
        </div>
        <div className="col-span-2 sm:col-span-1 flex gap-2">
          <div className="flex-1">
            <label htmlFor={rateId} className="block text-xs text-[#555] mb-1">
              {t("Expected rate (%)", "প্রত্যাশিত রেট (%)")}
            </label>
            <input
              id={rateId}
              type="text"
              inputMode="decimal"
              value={rate}
              onChange={(e) => setRate(cleanNumberText(e.target.value))}
              className="w-full px-2.5 py-2 border border-line bg-[#FCFBF8] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="shrink-0 bg-green-deep text-paper px-3 py-2 text-sm font-medium disabled:opacity-50 self-end"
          >
            {t("Add", "যোগ করুন")}
          </button>
        </div>
      </form>
    </section>
  );
}

type TFn = (en: string, bn: string) => string;

function ProfitLine({ projection, t }: { projection: InvestmentProjection | undefined; t: TFn }) {
  if (!projection || projection.instrumentType === "DONATION") return null;

  const profit = fmtTaka(projection.netProfit);
  let text: string;
  if (projection.basis === "confirmed") {
    text = t(`Actual profit ${profit}`, `প্রকৃত মুনাফা ${profit}`);
  } else if (projection.taxModelled) {
    text = t(
      `Est. profit ${profit} after ${projection.tdsPct}% tax`,
      `আনুমানিক মুনাফা ${profit} (${projection.tdsPct}% কর কেটে)`
    );
  } else {
    text = t(
      `Est. profit ${profit} (tax not modelled for this type)`,
      `আনুমানিক মুনাফা ${profit} (এই ধরনের জন্য কর হিসাব করা হয়নি)`
    );
  }
  if (projection.marketLinked) {
    text += t(" · indicative, not guaranteed", " · আনুমানিক, নিশ্চিত নয়");
  }

  return <div className="text-[11px] text-green-deep mt-0.5">{text}</div>;
}

function PortfolioSummaryCard({ summary, t }: { summary: PortfolioSummary; t: TFn }) {
  const stats = [
    { label: t("Invested", "বিনিয়োগ"), value: fmtTaka(summary.totalPrincipal), accent: false },
    { label: t("Est. profit", "আনুমানিক মুনাফা"), value: fmtTaka(summary.totalNetProfit), accent: true },
    { label: t("Value at maturity", "মেয়াদপূর্তির মূল্য"), value: fmtTaka(summary.totalMaturityValue), accent: false },
  ];

  return (
    <div className="bg-[#FAF9F5] border border-line p-3 mb-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        {stats.map((s) => (
          <div key={s.label}>
            <div className="text-[10.5px] text-muted uppercase tracking-wide">{s.label}</div>
            <div className={`font-mono font-semibold text-sm ${s.accent ? "text-green-deep" : ""}`}>{s.value}</div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted mt-2 leading-snug">
        {t(
          "Estimated from the rate and term you entered, after source tax, assuming you file a return (10% TDS on FDR). Real payouts you've confirmed count as actual profit. Not a guarantee of what any institution will pay.",
          "আপনার দেওয়া রেট ও মেয়াদ থেকে আনুমানিক হিসাব, উৎসে কর কেটে, ধরে নেওয়া হয়েছে আপনি রিটার্ন দাখিল করেন (এফডিআরে ১০% কর)। নিশ্চিত করা প্রকৃত পেমেন্ট প্রকৃত মুনাফা হিসেবে ধরা হয়েছে। কোনো প্রতিষ্ঠান কত দেবে তার নিশ্চয়তা নয়।"
        )}
        {summary.anyTaxNotModelled &&
          t(
            " Some types are shown before tax.",
            " কিছু ধরনের হিসাব কর ছাড়া দেখানো হয়েছে।"
          )}
      </p>
      <Link href="/reinvest" className="inline-block text-xs font-medium text-green-deep underline mt-2">
        {t("See where this money could work harder →", "এই টাকা আর কোথায় বেশি কাজ করতে পারে দেখুন →")}
      </Link>
    </div>
  );
}
