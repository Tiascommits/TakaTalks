"use client";

import { useId, useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { normalizePhone, toAsciiDigits } from "@/lib/format";
import { postForErrorCode, requestErrorMessage } from "@/lib/tracker/request-error";

export type ContactStatus = {
  email: string | null;
  emailVerifiedAt: string | null;
  phone: string | null;
  phoneVerifiedAt: string | null;
} | null;

type Step = "idle" | "choose" | "enter-email" | "enter-phone" | "enter-code" | "sent-email" | "done";

/**
 * The one place an account gets created (see
 * docs/feature-spec-tax-calculator.md: "account only appears at the one
 * moment it's actually needed"). Only offers a channel that's actually
 * deliverable — emailAvailable/whatsappAvailable reflect server config, not
 * just user preference, matching the "not available, never guessed" pattern
 * used on the rate scorecard.
 */
export function ReminderSignup({
  contact,
  emailAvailable,
  whatsappAvailable,
  linkError,
}: {
  contact: ContactStatus;
  emailAvailable: boolean;
  whatsappAvailable: boolean;
  linkError: string | null;
}) {
  const { t } = useLanguage();
  const emailId = useId();
  const phoneId = useId();
  const codeId = useId();

  const alreadyOn = Boolean(contact?.emailVerifiedAt || contact?.phoneVerifiedAt);
  const [step, setStep] = useState<Step>("idle");
  const [destination, setDestination] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!emailAvailable && !whatsappAvailable) return null; // nothing deliverable yet, don't offer it

  if (alreadyOn || step === "done") {
    return (
      <div className="bg-[#EFF6F1] border border-green px-3.5 py-2.5 text-xs text-green-deep">
        {t(
          "Maturity reminders are on" +
            (contact?.email ? ` (email: ${contact.email})` : "") +
            (contact?.phone ? ` (WhatsApp: ${contact.phone})` : ""),
          "মেয়াদপূর্তি reminder চালু আছে" +
            (contact?.email ? ` (email: ${contact.email})` : "") +
            (contact?.phone ? ` (WhatsApp: ${contact.phone})` : "")
        )}
      </div>
    );
  }

  // The API returns short codes; anything not listed here gets the general message.
  function describeError(code: string): string {
    switch (code) {
      case "too_soon":
        return t("Please wait a minute before requesting another code.", "আরেকটি কোড চাইতে এক মিনিট অপেক্ষা করুন।");
      case "send_failed":
        return t("We couldn't send it. Please try again in a few minutes.", "পাঠানো যায়নি। কয়েক মিনিট পরে আবার চেষ্টা করুন।");
      case "too_many_requests":
        return t("Too many requests. Please wait a few minutes and try again.", "অনেকবার চাওয়া হয়েছে। কয়েক মিনিট পরে আবার চেষ্টা করুন।");
      case "too_many_attempts":
        return t("Too many wrong codes. Please request a new one.", "অনেকবার ভুল কোড দেওয়া হয়েছে। নতুন কোড চেয়ে নিন।");
      case "invalid":
        return t("That code isn't right.", "কোডটা ঠিক নেই।");
      case "expired":
        return t("That code has expired. Please request a new one.", "কোডটার মেয়াদ শেষ। নতুন কোড চেয়ে নিন।");
      case "already_used":
        return t("That code was already used. Please request a new one.", "কোডটা আগেই ব্যবহার করা হয়েছে। নতুন কোড চেয়ে নিন।");
      case "invalid_email":
        return t("That email address doesn't look right. Check it and try again.", "ইমেইল ঠিকানাটি ঠিক মনে হচ্ছে না। দেখে আবার চেষ্টা করুন।");
      case "invalid_phone":
        return t("Write the number like 01712345678 or +8801712345678.", "নম্বরটি এভাবে লিখুন: 01712345678 বা +8801712345678।");
      default: {
        const { en, bn } = requestErrorMessage(code === "offline" ? null : 500);
        return t(en, bn);
      }
    }
  }

  async function submit(url: string, body: Record<string, string>, next: Step) {
    setSubmitting(true);
    setError(null);
    const code = await postForErrorCode(url, body);
    setSubmitting(false);
    if (code) setError(code);
    else setStep(next);
  }

  const submitEmail = () => submit("/api/account/link", { channel: "EMAIL", destination }, "sent-email");
  const submitPhone = () => submit("/api/account/link", { channel: "PHONE", destination }, "enter-code");
  // The code is stored against the number as the link route normalised it, so send the same form.
  const submitCode = () =>
    submit("/api/account/verify", { code: toAsciiDigits(code), destination: normalizePhone(destination) }, "done");

  function startOver() {
    setCode("");
    setError(null);
    setStep("choose");
  }

  return (
    <div className="bg-card border border-line px-3.5 py-3 text-sm">
      {linkError && (
        <p className="text-xs text-red mb-2">
          {t("That link didn't work, try again.", "সেই লিংকটা কাজ করেনি, আবার চেষ্টা করুন।")}
        </p>
      )}

      {step === "idle" && (
        <button
          onClick={() => setStep("choose")}
          className="text-green-deep underline text-xs font-medium"
        >
          {t("Get notified when an investment matures", "বিনিয়োগের মেয়াদ শেষ হলে খবর পান")}
        </button>
      )}

      {step === "choose" && (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted">
            {t(
              "We'll need to save this one detail so we can reach you.",
              "আপনাকে জানাতে শুধু এই একটি তথ্য সেভ করতে হবে।"
            )}
          </p>
          <div className="flex gap-2">
            {emailAvailable && (
              <button
                onClick={() => setStep("enter-email")}
                className="bg-green-deep text-paper px-3 py-1.5 text-xs font-medium"
              >
                {t("Email me", "ইমেইলে জানান")}
              </button>
            )}
            {whatsappAvailable && (
              <button
                onClick={() => setStep("enter-phone")}
                className="border border-green-deep text-green-deep px-3 py-1.5 text-xs font-medium"
              >
                {t("WhatsApp me", "WhatsApp-এ জানান")}
              </button>
            )}
          </div>
        </div>
      )}

      {step === "enter-email" && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={emailId} className="sr-only">
            {t("Email", "ইমেইল")}
          </label>
          <input
            id={emailId}
            type="email"
            placeholder="you@example.com"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="px-2.5 py-1.5 border border-line bg-[#FCFBF8] text-sm"
          />
          <button
            onClick={submitEmail}
            disabled={submitting || !destination}
            className="bg-green-deep text-paper px-3 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            {t("Send link", "লিংক পাঠাও")}
          </button>
        </div>
      )}

      {step === "enter-phone" && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={phoneId} className="sr-only">
            {t("Phone number", "ফোন নম্বর")}
          </label>
          <input
            id={phoneId}
            type="tel"
            placeholder="+8801XXXXXXXXX"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="px-2.5 py-1.5 border border-line bg-[#FCFBF8] text-sm"
          />
          <button
            onClick={submitPhone}
            disabled={submitting || !destination}
            className="bg-green-deep text-paper px-3 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            {t("Send code", "কোড পাঠাও")}
          </button>
        </div>
      )}

      {step === "enter-code" && (
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor={codeId} className="sr-only">
            {t("Code", "কোড")}
          </label>
          <input
            id={codeId}
            type="text"
            inputMode="numeric"
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="px-2.5 py-1.5 border border-line bg-[#FCFBF8] text-sm w-28"
          />
          <button
            onClick={submitCode}
            disabled={submitting || code.length < 4}
            className="bg-green-deep text-paper px-3 py-1.5 text-xs font-medium disabled:opacity-50"
          >
            {t("Confirm", "নিশ্চিত করুন")}
          </button>
        </div>
      )}

      {step === "sent-email" && (
        <p className="text-xs text-green-deep">
          {t(
            `Check ${destination} for a login link.`,
            `${destination} এ পাঠানো লিংকটি দেখুন।`
          )}
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-red mt-1.5">
          {describeError(error)}
        </p>
      )}

      {step !== "idle" && step !== "choose" && (
        <button
          type="button"
          onClick={startOver}
          disabled={submitting}
          className="mt-2 text-green-deep underline text-xs disabled:opacity-50"
        >
          {t("Change / send again", "বদলান / আবার পাঠান")}
        </button>
      )}
    </div>
  );
}
