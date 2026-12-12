import { useEffect, useState } from "react";
import { helpersApi, helpLabel } from "@/api/helpers";
import { Drawer } from "@/components/ui/Overlay";
import { SelectField } from "@/components/ui/Fields";
import { EmptyState } from "@/components/ui/Panel";
import { clock, longDate } from "@/lib/format";
import type { DailyHelper, HelperMonth } from "@/types/domain";

const monthKey = (back: number) => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - back);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const monthName = (key: string) => new Date(`${key}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
export const hoursText = (mins: number) => (mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} min` : ""}`.trim());

/** Which days a helper came, and for how long. Residents and the office can open it. */
export function AttendanceDrawer({ helper, onClose, showPass = false }: { helper: DailyHelper | null; onClose: () => void; showPass?: boolean }) {
  const [month, setMonth] = useState(monthKey(0));
  const [data, setData] = useState<HelperMonth>();
  const [pass, setPass] = useState<{ code: string; qr?: string }>();
  const [error, setError] = useState<string>();
  const id = helper?.id;

  useEffect(() => {
    if (!id) return;
    let stale = false;
    setData(undefined);
    setError(undefined);
    helpersApi.month(id, month).then((m) => !stale && setData(m)).catch((e: Error) => !stale && setError(e.message));
    return () => {
      stale = true;
    };
  }, [id, month]);

  useEffect(() => {
    if (!id || !showPass) return;
    let stale = false;
    setPass(undefined);
    helpersApi.pass(id).then((p) => !stale && setPass(p)).catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [id, showPass]);

  return (
    <Drawer open={Boolean(helper)} onClose={onClose} title={helper ? `${helper.name} · ${helpLabel(helper.kind)}` : "Daily help"}>
      {helper && (
        <div className="space-y-6">
          {showPass && (
            <section className="rounded-2xl border border-line bg-paper-2 p-4 text-center">
              <p className="text-[12.5px] font-medium tracking-wide text-ink-soft uppercase">Gate pass for today</p>
              <p className="mt-1 font-mono text-[34px] font-semibold tracking-[0.18em]">{pass?.code ?? helper.code ?? "------"}</p>
              {pass?.qr && <img src={pass.qr} alt={`QR code for ${helper.name}'s gate pass`} className="mx-auto mt-3 size-40 rounded-lg bg-white p-2" />}
              <p className="mt-2 text-[13px] text-ink-soft">{helper.name.split(" ")[0]} shows this to the guard. The code changes every day.</p>
            </section>
          )}

          <SelectField label="Month" value={month} onChange={(e) => setMonth(e.target.value)}>
            {[0, 1, 2].map((b) => (
              <option key={b} value={monthKey(b)}>{monthName(monthKey(b))}</option>
            ))}
          </SelectField>

          {error ? (
            <p role="alert" className="text-[14px] font-medium">{error}</p>
          ) : !data ? (
            <p role="status" className="text-[14px] text-ink-soft">Loading attendance...</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-line p-4">
                  <p className="text-[13px] text-ink-soft">Days present</p>
                  <p className="mt-1 text-[28px] leading-none font-semibold tabular-nums">{data.daysPresent}</p>
                </div>
                <div className="rounded-2xl border border-line p-4">
                  <p className="text-[13px] text-ink-soft">Time in the society</p>
                  <p className="mt-1 text-[28px] leading-none font-semibold tabular-nums">{hoursText(data.totalMinutes)}</p>
                </div>
              </div>
              {data.visits.length === 0 ? (
                <EmptyState title="No visits this month" text="Days show up here after the guard checks them in." />
              ) : (
                <ul className="divide-y divide-line/70 rounded-2xl border border-line">
                  {[...data.visits].reverse().map((v) => (
                    <li key={`${v.date}-${v.checkIn}`} className="flex items-center justify-between gap-3 px-4 py-3 text-[14px]">
                      <span className="font-medium">{longDate(v.checkIn)}</span>
                      <span className="text-right text-ink-soft">
                        {clock(v.checkIn)} to {v.checkOut ? clock(v.checkOut) : v.inside ? "still inside" : "not checked out"}
                        {v.checkOut || v.inside ? ` · ${hoursText(v.minutes)}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </Drawer>
  );
}
