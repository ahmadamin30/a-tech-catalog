"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  MessageCircle,
  Save,
  Store,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type { StorefrontSettings } from "@/types/catalog";

interface SettingsManagerProps {
  settings: StorefrontSettings;
  onSettingsUpdated: (updated: StorefrontSettings) => void;
  onNotify: (message: string, variant?: "success" | "error") => void;
}

const CURRENCY_PRESETS = ["₺", "$", "€"];

export function SettingsManager({
  settings,
  onSettingsUpdated,
  onNotify,
}: SettingsManagerProps) {
  const { t } = useLanguage();

  const [storeName, setStoreName] = useState(settings.storeName);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [currencySymbol, setCurrencySymbol] = useState(settings.currencySymbol);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSavedBanner(false);

    if (!storeName.trim()) {
      setError("Store name is required.");
      return;
    }

    const cleanedPhone = whatsappNumber.replace(/[^\d]/g, "");
    if (cleanedPhone.length < 7) {
      setError("Enter a valid WhatsApp number in international format (e.g. 905xxxxxxxxx).");
      return;
    }

    if (!currencySymbol.trim()) {
      setError("Currency symbol is required.");
      return;
    }

    if (newPassword.trim() && newPassword.trim().length < 4) {
      setError("New password must be at least 4 characters.");
      return;
    }

    setIsSaving(true);
    try {
      const payload: Record<string, string> = {
        storeName: storeName.trim(),
        whatsappNumber: cleanedPhone,
        currencySymbol: currencySymbol.trim(),
      };
      if (newPassword.trim()) {
        payload.newPassword = newPassword.trim();
      }

      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = (await response.json().catch(() => null)) as
        | (StorefrontSettings & { error?: string; details?: string[] })
        | null;

      if (!response.ok || !body?.storeName) {
        const message =
          body?.details?.join(" ") || body?.error || "Failed to save settings.";
        throw new Error(message);
      }

      onSettingsUpdated(body);
      setWhatsappNumber(body.whatsappNumber);
      setNewPassword("");
      setSavedBanner(true);
      onNotify("Store settings updated successfully.", "success");
    } catch (saveErr) {
      setError(
        saveErr instanceof Error ? saveErr.message : "Failed to save settings."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-6"
    >
      <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
          <Store className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-zinc-50">
            {t("admin.settings")}
          </h2>
          <p className="text-xs text-zinc-400">
            Configure storefront identity, WhatsApp checkout number, currency, and admin password.
          </p>
        </div>
      </div>

      {/* Store Name */}
      <div>
        <label
          htmlFor="settings-store-name"
          className="mb-1.5 block text-xs font-medium text-zinc-300"
        >
          {t("admin.storeName")}
        </label>
        <input
          id="settings-store-name"
          type="text"
          required
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          placeholder="A Tech"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
        />
      </div>

      {/* WhatsApp Number */}
      <div>
        <label
          htmlFor="settings-whatsapp"
          className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-zinc-300"
        >
          <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />
          <span>{t("admin.whatsappNumber")}</span>
        </label>
        <input
          id="settings-whatsapp"
          type="tel"
          required
          value={whatsappNumber}
          onChange={(e) => setWhatsappNumber(e.target.value)}
          placeholder="905320001453"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
        />
        <p className="mt-1.5 text-[11px] text-zinc-500">
          International format without &quot;+&quot; or spaces (e.g.{" "}
          <span className="font-mono text-zinc-300">905xxxxxxxxx</span>).
        </p>
      </div>

      {/* Currency Symbol */}
      <div>
        <label
          htmlFor="settings-currency"
          className="mb-1.5 block text-xs font-medium text-zinc-300"
        >
          {t("admin.currencySymbol")}
        </label>
        <div className="flex items-center gap-2">
          <input
            id="settings-currency"
            type="text"
            required
            maxLength={5}
            value={currencySymbol}
            onChange={(e) => setCurrencySymbol(e.target.value)}
            className="w-28 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-center text-sm font-bold text-zinc-100 focus:border-emerald-500/60 focus:outline-none"
          />
          <div className="flex items-center gap-1.5">
            {CURRENCY_PRESETS.map((symbol) => (
              <button
                key={symbol}
                type="button"
                onClick={() => setCurrencySymbol(symbol)}
                className={`h-10 w-10 rounded-xl border text-sm font-bold transition ${
                  currencySymbol === symbol
                    ? "border-emerald-500 bg-emerald-500/20 text-emerald-300"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100"
                }`}
              >
                {symbol}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Optional Change Admin Password */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950/70 p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <Lock className="h-4 w-4 text-amber-400" />
          <span>{t("admin.changePassword")}</span>
        </div>
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={`${t("admin.newPassword")} (leave blank to keep current)`}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2.5 ps-3.5 pe-10 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute end-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-100"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-300"
        >
          {error}
        </div>
      )}

      {savedBanner && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-semibold text-emerald-300"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>Store settings saved successfully!</span>
        </div>
      )}

      <div className="flex justify-end border-t border-zinc-800 pt-4">
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-500 px-6 text-xs font-bold text-zinc-950 shadow-sm shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          <span>{t("admin.saveChanges")}</span>
        </button>
      </div>
    </form>
  );
}
