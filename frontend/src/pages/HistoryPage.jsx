import { useEffect, useState } from "react";
import {
  Clock,
  Check,
  Repeat,
  Trash2,
  X,
  Search,
  History as HistoryIcon,
  AlertTriangle,
  CalendarDays,
  Shirt,
  Sparkles,
} from "lucide-react";

import {
  getSchedules,
  createSchedule,
  deleteSchedule,
} from "../services/api";

import logo from "../assets/Glossy_Cherry_SlayDay_Wordmark.png";

/* =========================================
   INPUT STYLES
========================================= */

const inputClass =
  "w-full rounded-xl border border-[#713044]/70 bg-[#24070E]/80 px-4 py-3 text-xs text-white outline-none transition placeholder:text-[#98717c] focus:border-[#b46b80] focus:ring-2 focus:ring-[#713044]/30";

/* =========================================
   DATE HELPERS
========================================= */

function toDateStr(d) {
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${d.getFullYear()}-${month}-${day}`;
}

function todayStr() {
  return toDateStr(new Date());
}

function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);

  return toDateStr(d);
}

function dateBadge(dateStr) {
  const d = new Date(dateStr + "T00:00:00");

  return {
    dow: d.toLocaleDateString(undefined, {
      weekday: "short",
    }).toUpperCase(),

    day: d.getDate(),
  };
}

function formatShort(dateStr) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
    }
  );
}

function formatMonth(monthStr) {
  return new Date(monthStr + "-01T00:00:00").toLocaleDateString(
    undefined,
    {
      month: "long",
      year: "numeric",
    }
  );
}

function formatTime(time) {
  if (!time) return "";

  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";

  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/* =========================================
   OUTFIT THUMBNAIL
========================================= */

function OutfitThumb({ items }) {
  return (
    <div className="grid h-28 w-full grid-cols-2 gap-1.5 overflow-hidden rounded-xl border border-[#713044]/50 bg-[#24070E] p-2 shadow-[inset_0_3px_12px_rgba(0,0,0,0.6)]">
      {items.slice(0, 4).map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-center rounded-lg border border-white/10 bg-[#521014]/65 text-[10px] font-bold uppercase text-[#e8cbd3]"
        >
          {item.type.slice(0, 3)}
        </div>
      ))}
    </div>
  );
}

/* =========================================
   STATISTICS CARD
========================================= */

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-[#713044]/50 bg-[#24070E]/70 px-4 py-4 text-center shadow-[inset_0_2px_12px_rgba(0,0,0,0.5),0_6px_18px_rgba(0,0,0,0.2)] backdrop-blur-xl">
      <div className="mb-2 flex justify-center text-[#d99aaa]">
        <Icon size={19} />
      </div>

      <p className="text-xs font-medium text-[#e8cbd3]/75">
        {label}
      </p>

      <p className="mt-1 text-2xl font-bold text-white">
        {value}
      </p>

      {hint && (
        <p className="mt-1 truncate text-[10px] text-[#c3a5ad]">
          {hint}
        </p>
      )}
    </div>
  );
}

/* =========================================
   HISTORY OUTFIT CARD
========================================= */

function HistoryCard({ entry, onAgain, onDelete }) {
  const badge = dateBadge(entry.schedule_date);

  const details = [
    entry.activity,
    formatTime(entry.schedule_time),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="group overflow-hidden rounded-2xl border border-[#713044]/55 bg-[#24070E]/75 p-3 shadow-[inset_0_3px_14px_rgba(0,0,0,0.55),inset_0_-2px_10px_rgba(82,16,20,0.2),0_8px_20px_rgba(0,0,0,0.2)] backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-[#a45b70]/70 hover:bg-[#521014]/30">

      {/* CARD TOP */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="max-w-[55%] truncate rounded-full border border-[#713044]/60 bg-[#521014]/50 px-3 py-1 text-[10px] font-semibold text-[#f0d8df]">
          {entry.activity || "Everyday"}
        </span>

        <span className="text-[10px] text-[#c3a5ad]">
          {badge.dow} · {formatShort(entry.schedule_date)}
        </span>
      </div>

      {/* OUTFIT PREVIEW */}
      <OutfitThumb items={entry.items} />

      {/* OUTFIT DETAILS */}
      <div className="mt-3">
        <h3 className="truncate text-sm font-bold text-white">
          {entry.outfit_name}
        </h3>

        <p className="mt-1 text-[10px] text-[#c3a5ad]">
          {details || "Outfit worn"}
        </p>
      </div>

      {/* CLOTHING ITEMS */}
      <div className="mt-3 flex flex-wrap gap-1">
        {entry.items.map((item) => (
          <span
            key={item.id}
            className="max-w-full truncate rounded-full border border-[#713044]/50 bg-[#521014]/35 px-2 py-1 text-[9px] text-[#e8cbd3]"
          >
            {item.name}
          </span>
        ))}
      </div>

      {/* CARD ACTIONS */}
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-[10px] text-[#c3a5ad]">
          <Check size={11} className="mr-1 inline" />
          Worn
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDelete}
            title="Remove from history"
            aria-label="Remove from history"
            className="rounded-lg border border-[#713044]/60 px-2.5 py-2 text-[#d99aaa] transition hover:bg-[#521014]"
          >
            <Trash2 size={13} />
          </button>

          <button
            type="button"
            onClick={onAgain}
            className="inline-flex items-center gap-1 rounded-lg bg-[#791d35] px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-[#9b2947]"
          >
            <Repeat size={12} />
            Wear Again
          </button>
        </div>
      </div>
    </article>
  );
}

/* =========================================
   WEAR AGAIN MODAL
========================================= */

function WearAgainModal({ entry, onClose, onSaved }) {
  const [date, setDate] = useState(addDays(1));
  const [time, setTime] = useState(entry.schedule_time || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const notClean = entry.items.filter(
    (item) => item.status !== "clean"
  );

  async function handleSave() {
    setError("");

    if (!date || date < todayStr()) {
      setError("Please pick today or a future date.");
      return;
    }

    setSaving(true);

    try {
      await createSchedule({
        outfit_id: entry.outfit_id,
        schedule_date: date,
        schedule_time: time || null,
        activity: entry.activity,
        notes: entry.notes,
      });

      onSaved(
        `"${entry.outfit_name}" is planned again for ${formatShort(date)}.`
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to plan this outfit."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md rounded-3xl border border-[#713044]/60 bg-gradient-to-br from-[#521014] to-[#24070E] p-6 text-white shadow-[inset_0_3px_15px_rgba(0,0,0,0.45),0_20px_50px_rgba(0,0,0,0.5)]">

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full border border-white/20 bg-white/10 p-2 transition hover:bg-white/20"
        >
          <X size={18} />
        </button>

        <div className="mb-4 inline-flex rounded-2xl border border-white/10 bg-white/10 p-3 text-[#e8bdca]">
          <Repeat size={24} />
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#d99aaa]">
          Wear Again
        </p>

        <h2 className="mt-1 text-2xl font-bold text-white">
          {entry.outfit_name}
        </h2>

        <p className="mb-5 mt-1 text-sm leading-relaxed text-[#e8cbd3]/70">
          Pick a new day and we'll add this look to your planner
          {entry.activity ? ` for ${entry.activity}` : ""}.
        </p>

        {error && (
          <p className="mb-4 rounded-xl border border-red-300/20 bg-red-950/40 p-3 text-sm text-red-200">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#f0d8df]">
              New date
            </label>

            <input
              type="date"
              value={date}
              min={todayStr()}
              onChange={(e) => setDate(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#f0d8df]">
              Time (optional)
            </label>

            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {notClean.length > 0 && (
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-[#e9b5a9]">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />

            {notClean.map((item) => item.name).join(", ")}{" "}
            {notClean.length > 1 ? "are" : "is"} not clean right now.
            Make sure{" "}
            {notClean.length > 1 ? "they're" : "it's"} washed by then.
          </p>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="mt-5 w-full rounded-2xl bg-[#791d35] px-5 py-4 font-semibold text-white transition hover:bg-[#9b2947] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Add to Planner"}
        </button>
      </div>
    </div>
  );
}

/* =========================================
   HISTORY PAGE
========================================= */

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [search, setSearch] = useState("");
  const [activityFilter, setActivityFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");

  const [again, setAgain] = useState(null);

  /* LOAD HISTORY */

  async function loadHistory() {
    try {
      setLoading(true);

      const response = await getSchedules("worn");

      setHistory(response.data);
      setError("");
    } catch (err) {
      setError("Unable to load your outfit history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  /* DELETE HISTORY */

  async function handleDelete(entry) {
    if (
      !window.confirm(
        `Remove "${entry.outfit_name}" (${formatShort(
          entry.schedule_date
        )}) from your history?`
      )
    ) {
      return;
    }

    try {
      await deleteSchedule(entry.id);

      setMessage("Removed from history.");
      setError("");

      await loadHistory();
    } catch (err) {
      setError("Unable to remove this entry.");
    }
  }

  /* FILTER OPTIONS */

  const activities = [
    ...new Set(
      history.map((h) => h.activity).filter(Boolean)
    ),
  ].sort();

  const months = [
    ...new Set(
      history.map((h) => h.schedule_date.slice(0, 7))
    ),
  ].sort().reverse();

  /* SEARCH AND FILTER */

  const query = search.trim().toLowerCase();

  const filtered = history.filter((h) => {
    const matchesSearch =
      !query ||
      h.outfit_name.toLowerCase().includes(query) ||
      (h.activity || "").toLowerCase().includes(query);

    const matchesActivity =
      !activityFilter || h.activity === activityFilter;

    const matchesMonth =
      !monthFilter ||
      h.schedule_date.startsWith(monthFilter);

    return (
      matchesSearch &&
      matchesActivity &&
      matchesMonth
    );
  });

  /* GROUP BY MONTH */

  const groups = months
    .map((month) => ({
      month,
      entries: filtered.filter((h) =>
        h.schedule_date.startsWith(month)
      ),
    }))
    .filter((group) => group.entries.length > 0);

  /* STATISTICS */

  const counts = {};

  history.forEach((h) => {
    counts[h.outfit_id] = counts[h.outfit_id] || {
      name: h.outfit_name,
      times: 0,
    };

    counts[h.outfit_id].times += 1;
  });

  const mostWorn = Object.values(counts).sort(
    (a, b) => b.times - a.times
  )[0];

  /* LOADING SCREEN */

  if (loading) {
    return (
      <main className="min-h-screen bg-[#24070E] p-8 text-center text-white">
        Loading your Style Archive...
      </main>
    );
  }

  /* =========================================
     PAGE DESIGN
  ========================================= */

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#24070E] via-[#35080F] to-[#24070E] text-white">
      <main className="flex-1 px-5 py-10 sm:px-8">
        <div className="mx-auto max-w-6xl">

          {/* PAGE TITLE */}

          <section className="mb-8 text-center">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.35em] text-[#c58a9b]">
              SLAYDAY · YOUR OUTFIT JOURNEY
            </p>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Style Archive
            </h1>

            <p className="mt-2 text-xs text-[#c3a5ad]">
              A collection of looks you've loved and worn.
            </p>
          </section>

          {/* ERROR MESSAGE */}

          {error && (
            <p className="mb-4 rounded-xl border border-red-400/20 bg-red-950/40 p-3 text-sm text-red-200">
              {error}
            </p>
          )}

          {/* SUCCESS MESSAGE */}

          {message && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-[#713044]/60 bg-[#521014]/50 p-3 text-sm text-[#f2dce3]">
              <span>{message}</span>

              <button
                type="button"
                onClick={() => setMessage("")}
                aria-label="Dismiss message"
                className="shrink-0 text-[#e8cbd3] hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {/* SEARCH AND FILTERS */}

          <section className="mb-7">
            <div className="flex flex-col gap-3 lg:flex-row">
              <div className="relative flex-1">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[#c3a5ad]"
                />

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search your outfits..."
                  className="w-full rounded-xl border border-[#713044]/70 bg-[#24070E]/80 py-3 pl-10 pr-4 text-xs text-white outline-none placeholder:text-[#98717c] shadow-[inset_0_2px_8px_rgba(0,0,0,0.4)] focus:border-[#b46b80]"
                />
              </div>

              <select
                value={activityFilter}
                onChange={(e) =>
                  setActivityFilter(e.target.value)
                }
                className="rounded-xl border border-[#713044]/70 bg-[#24070E] px-4 py-3 text-xs text-[#ead8de] outline-none focus:border-[#b46b80]"
              >
                <option value="">All Occasions</option>

                {activities.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>

              <select
                value={monthFilter}
                onChange={(e) =>
                  setMonthFilter(e.target.value)
                }
                className="rounded-xl border border-[#713044]/70 bg-[#24070E] px-4 py-3 text-xs text-[#ead8de] outline-none focus:border-[#b46b80]"
              >
                <option value="">All Months</option>

                {months.map((month) => (
                  <option key={month} value={month}>
                    {formatMonth(month)}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* STATISTICS */}

          <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              icon={CalendarDays}
              label="Times Worn"
              value={history.length}
            />

            <StatCard
              icon={Shirt}
              label="Different Outfits"
              value={Object.keys(counts).length}
            />

            <StatCard
              icon={Sparkles}
              label="Most Worn"
              value={mostWorn ? mostWorn.times : 0}
              hint={mostWorn ? mostWorn.name : "No outfit yet"}
            />
          </section>

          {/* EMPTY HISTORY */}

          {history.length === 0 ? (
            <div className="rounded-2xl border border-[#713044]/60 bg-[#24070E]/70 p-12 text-center shadow-[inset_0_3px_12px_rgba(0,0,0,0.5)]">
              <HistoryIcon
                size={38}
                className="mx-auto mb-4 text-[#c58a9b]"
              />

              <h2 className="font-semibold text-white">
                Your Style Archive is Empty
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm text-[#c3a5ad]">
                Your worn outfits will appear here once you mark
                them as worn in your Outfit Planner.
              </p>
            </div>
          ) : groups.length === 0 ? (
            <div className="rounded-2xl border border-[#713044]/60 bg-[#24070E]/70 p-8 text-center text-sm text-[#c3a5ad]">
              No outfit history matches your search.
            </div>
          ) : (

            /* MONTHLY ARCHIVE */

            <div className="space-y-8">
              {groups.map((group) => (
                <section key={group.month}>

                  {/* MONTH TITLE */}

                  <div className="mb-4 flex items-center gap-3">
                    <h2 className="text-lg font-bold text-[#f4e3e8]">
                      {formatMonth(group.month)}
                    </h2>

                    <div className="h-px flex-1 bg-gradient-to-r from-[#713044]/70 to-transparent" />
                  </div>

                  {/* OUTFIT CARDS */}

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {group.entries.map((entry) => (
                      <HistoryCard
                        key={entry.id}
                        entry={entry}
                        onAgain={() => setAgain(entry)}
                        onDelete={() => handleDelete(entry)}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* WEAR AGAIN MODAL */}

          {again && (
            <WearAgainModal
              entry={again}
              onClose={() => setAgain(null)}
              onSaved={(text) => {
                setAgain(null);
                setMessage(text);
                setError("");
              }}
            />
          )}

        </div>
      </main>

      {/* FOOTER */}

      <footer className="border-t border-white/10 bg-[#24040A]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <img
            src={logo}
            alt="SlayDay"
            className="h-10 w-auto object-contain"
          />

          <p className="text-[10px] text-white/60">
            © {new Date().getFullYear()} SlayDay. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}