"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { GOOGLE_CALENDAR_SCOPE } from "@/lib/reminder/reminder";

type CalendarConnectProps = {
  configured: boolean;
  linked: boolean;
  calendarId: string | null;
  lastSyncedAt: string | null;
  lastError: string | null;
};

function formatSyncedAt(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function CalendarConnect({
  configured,
  linked,
  calendarId,
  lastSyncedAt,
  lastError,
}: CalendarConnectProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const disconnected = lastError !== null && linked;

  useEffect(() => {
    if (!configured || linked) return;
    const params = new URLSearchParams(window.location.search);
    if (!params.has("calendar")) return;

    params.delete("calendar");
    const query = params.toString();
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);

    let cancelled = false;
    (async () => {
      setBusy(true);
      try {
        const response = await fetch("/api/calendar/connect", { method: "POST" });
        if (!response.ok) {
          if (!cancelled) {
            setError(
              response.status === 409
                ? "Izin Google belum tersimpan. Coba hubungkan lagi."
                : "Sinkron belum berhasil. Coba hubungkan lagi.",
            );
          }
          return;
        }
        router.refresh();
      } catch {
        if (!cancelled) setError("Tidak bisa terhubung. Coba lagi.");
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [configured, linked, router]);

  async function handleConnect() {
    setPending(true);
    setError(null);
    try {
      const result = await authClient.linkSocial({
        provider: "google",
        scopes: [GOOGLE_CALENDAR_SCOPE],
        callbackURL: "/pengingat?calendar=connected",
        errorCallbackURL: "/pengingat?calendar=error",
      });
      if (result.error) {
        setError("Gagal membuka izin Google. Coba lagi.");
        setPending(false);
      }
    } catch {
      setError("Tidak bisa terhubung. Coba lagi.");
      setPending(false);
    }
  }

  async function handleDisconnect() {
    if (!window.confirm("Putuskan Google Kalender? Acara SeimbangKu di Google akan dihapus.")) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/calendar", { method: "DELETE" });
      if (!response.ok) {
        setError("Sambungan belum bisa diputus. Coba lagi.");
        return;
      }
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (!configured) {
    return (
      <p className="mt-3 text-[13px] leading-5 text-[#b8cfc2]">
        Sinkron Google Kalender belum dikonfigurasi di server ini. Pakai tautan
        atau file .ics di bawah.
      </p>
    );
  }

  return (
    <div className="mt-3 flex flex-col gap-2">
      {linked && !disconnected ? (
        <>
          <p className="text-[13px] leading-5 text-[#b8cfc2]">
            Terhubung. Pengingat aktif disinkronkan otomatis ke Google Kalender.
            {calendarId && formatSyncedAt(lastSyncedAt)
              ? ` Sinkron terakhir ${formatSyncedAt(lastSyncedAt)}.`
              : null}
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={handleDisconnect}
            className="min-h-11 w-full border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            {busy ? "Memutuskan..." : "Putuskan Google Kalender"}
          </Button>
        </>
      ) : (
        <>
          {disconnected ? (
            <p role="status" className="rounded-[14px] bg-white/10 px-4 py-3 text-[13px] leading-5">
              Sambungan terputus. Acara di Google tidak diperbarui sampai kamu
              menghubungkan lagi.
            </p>
          ) : null}
          <Button
            type="button"
            disabled={pending || busy}
            onClick={handleConnect}
            className="min-h-11 w-full"
          >
            {pending || busy
              ? "Menyiapkan..."
              : disconnected
                ? "Hubungkan lagi"
                : "Hubungkan Google Kalender"}
          </Button>
        </>
      )}

      {error ? (
        <p role="alert" className="rounded-[14px] bg-white/10 px-4 py-3 text-[13px] leading-5">
          {error}
        </p>
      ) : null}
    </div>
  );
}
