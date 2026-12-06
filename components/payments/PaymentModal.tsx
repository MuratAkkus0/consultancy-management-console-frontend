"use client";

import { useState } from "react";
import { useTranslations } from "@/i18n/client";
import { X, Copy, Check, Building2, CreditCard, AlertCircle } from "lucide-react";
import { ORGANIZATION } from "@/lib/site-config";

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  paymentId: string;
  description: string;
  amount: number;
  currency: string;
}

const BANK = {
  name: ORGANIZATION.bankName,
  holder: ORGANIZATION.accountHolder,
  iban: ORGANIZATION.iban,
  bic: ORGANIZATION.bic,
};

function generatePaymentCode(paymentId: string): string {
  return `MSG-${paymentId.slice(0, 8).toUpperCase()}`;
}

export default function PaymentModal({
  open,
  onClose,
  paymentId,
  description,
  amount,
  currency,
}: PaymentModalProps) {
  const [copied, setCopied] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);
  const t = useTranslations("paymentPage.modal");

  if (!open) return null;

  const paymentCode = generatePaymentCode(paymentId);

  const copyToClipboard = async (text: string, which: "iban" | "code") => {
    try {
      await navigator.clipboard.writeText(text);
      if (which === "iban") {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        setCodeCopied(true);
        setTimeout(() => setCodeCopied(false), 2000);
      }
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      if (which === "iban") {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        setCodeCopied(true);
        setTimeout(() => setCodeCopied(false), 2000);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-gradient-to-r from-primary to-primary-dark px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-bold text-lg">{t("title")}</h3>
              <p className="text-primary-light text-xs">{description}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/80 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="bg-primary-soft rounded-xl p-4 text-center border border-primary-light">
            <p className="text-sm text-primary-dark font-medium">{t("amountLabel")}</p>
            <p className="text-3xl font-bold text-brand-700 mt-1">
              {amount.toLocaleString()} {currency}
            </p>
          </div>

          <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
            <div className="flex items-start gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
              <p className="text-sm text-blue-700 font-medium">
                {t("instruction")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-white px-3 py-2 rounded-lg text-sm font-mono font-bold text-blue-800 border border-blue-200 select-all">
                {paymentCode}
              </code>
              <button
                onClick={() => copyToClipboard(paymentCode, "code")}
                className="shrink-0 p-2 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 transition-colors"
                title={t("copyCode")}
              >
                {codeCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              {t("bankInfo")}
            </h4>

            <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">{t("bank")}</span>
                <span className="text-sm font-medium text-gray-900">{BANK.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">{t("accountHolder")}</span>
                <span className="text-sm font-medium text-gray-900">{BANK.holder}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">{t("iban")}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-mono font-bold text-gray-900">{BANK.iban}</span>
                  <button
                    onClick={() => copyToClipboard(BANK.iban.replace(/\s/g, ""), "iban")}
                    className="p-1 rounded-md hover:bg-gray-200 text-gray-500 hover:text-gray-700 transition-colors"
                    title={t("copyIban")}
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">{t("bic")}</span>
                <span className="text-sm font-mono font-medium text-gray-900">{BANK.bic}</span>
              </div>
            </div>
          </div>

          <div className="bg-yellow-50 rounded-xl p-3 border border-yellow-100">
            <p className="text-xs text-yellow-700 leading-relaxed">
              {t("warning")}
            </p>
          </div>
        </div>

        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium transition-colors"
          >
            {t("close")}
          </button>
        </div>
      </div>
    </div>
  );
}
