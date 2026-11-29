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

const inputClass =
  "w-full rounded-xl border border-line bg-page px-4 py-3 text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-brand/20";

/* ---------- DATE HELPERS ---------- */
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
    dow: d.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase(),
    day: d.getDate(),
  };
}

function formatShort(dateStr) {
  return new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatMonth(monthStr) {
  return new Date(monthStr + "-01T00:00:00").toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function formatTime(time) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/* ---------- SMALL COMPONENTS ---------- */
// Placeholder hanggang may photo feature na
function OutfitThumb({ items }) {
  return (
    <div className="grid h-20 w-20 shrink-0 grid-cols-2 gap-1 overflow-hidden rounded-2xl bg-brand-soft p-1">
      {items.slice(0, 4).map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-center rounded-lg bg-card text-[10px] font-bold uppercase text-accent"
        >
          {item.type.slice(0, 3)}
        </div>
      ))}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl border border-line/60 bg-card/70 p-5 shadow-sm">
      <div className="mb-3 inline-flex rounded-xl bg-brand-soft p-2.5 text-accent">
        <Icon size={20} />
      </div>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 truncate text-2xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function HistoryCard({ entry, onAgain, onDelete }) {
  const badge = dateBadge(entry.schedule_date);
  const details = [entry.activity, formatTime(entry.schedule_time)]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-card/80 p-4 shadow-sm">
      <div className="flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-soft text-accent">
        <span className="text-[11px] font-bold tracking-wider">{badge.dow}</span>
        <span className="text-2xl font-bold">{badge.day}</span>
      </div>

      <OutfitThumb items={entry.items} />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate text-lg font-semibold text-ink">
            {entry.outfit_name}
          </h3>
          <span className="inline-flex items-center gap-1 rounded-full border border-line bg-brand-soft px-3 py-0.5 text-xs font-semibold text-accent">
            Worn <Check size={12} />
          </span>
        </div>

        <p className="mt-1 flex items-center gap-1 text-sm text-muted">
          <Clock size={14} />
          {details || "No activity set"}
        </p>

        <div className="mt-2 flex flex-wrap gap-1.5">
          {entry.items.map((item) => (
            <span
              key={item.id}
              className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs text-accent"
            >
              {item.name}
            </span>
          ))}
        </div>

        {entry.notes && (
          <p className="mt-2 text-xs italic text-muted">“{entry.notes}”</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onAgain}
          className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
        >
          <Repeat size={16} />
          Wear again
        </button>
        <button
          type="button"
          onClick={onDelete}
          title="Remove from history"
          aria-label="Remove from history"
          className="rounded-xl border border-line bg-card p-2.5 text-rose-600 transition hover:border-rose-300 hover:bg-rose-50"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}

/* ---------- WEAR AGAIN MODAL ---------- */
function WearAgainModal({ entry, onClose, onSaved }) {
  const [date, setDate] = useState(addDays(1));
  const [time, setTime] = useState(entry.schedule_time || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const notClean = entry.items.filter((item) => item.status !== "clean");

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
      onSaved(`"${entry.outfit_name}" is planned again for ${formatShort(date)}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to plan this outfit.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div className="relative w-full max-w-md rounded-3xl bg-card p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full border border-line p-2 text-ink hover:bg-brand-soft"
        >
          <X size={18} />
        </button>

        <div className="mb-4 inline-flex rounded-2xl bg-brand-soft p-3 text-accent">
          <Repeat size={24} />
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          Wear again
        </p>
        <h2 className="mt-1 text-2xl font-bold text-ink">{entry.outfit_name}</h2>
        <p className="mb-5 mt-1 text-sm text-muted">
          Pick a new day and we'll add this look to your planner
          {entry.activity ? ` for ${entry.activity}` : ""}.
        </p>

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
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
            <label className="mb-2 block text-sm font-medium text-ink">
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
          <p className="mt-3 flex items-start gap-1 text-xs text-status-laundry-text">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            {notClean.map((item) => item.name).join(", ")}{" "}
            {notClean.length > 1 ? "are" : "is"} not clean right now. Make sure{" "}
            {notClean.length > 1 ? "they're" : "it's"} washed by then.
          </p>
        )}

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="mt-5 w-full rounded-2xl bg-brand px-5 py-4 font-semibold text-white transition hover:bg-brand-hover disabled:opacity-50"
        >
          {saving ? "Saving..." : "Add to planner"}
        </button>
      </div>
    </div>
  );
}

/* ---------- PAGE ---------- */
export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [activityFilter, setActivityFilter] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [again, setAgain] = useState(null);

  async function loadHistory() {
    try {
      const response = await getSchedules("worn");
      setHistory(response.data);
    } catch (err) {
      setError("Unable to load your outfit history.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function handleDelete(entry) {
    if (!window.confirm(`Remove "${entry.outfit_name}" (${formatShort(entry.schedule_date)}) from your history?`)) {
      return;
    }
    try {
      await deleteSchedule(entry.id);
      setMessage("Removed from history.");
      loadHistory();
    } catch (err) {
      setError("Unable to remove this entry.");
    }
  }

  // Mga pagpipilian sa filter
  const activities = [...new Set(history.map((h) => h.activity).filter(Boolean))].sort();
  const months = [...new Set(history.map((h) => h.schedule_date.slice(0, 7)))];

  const query = search.trim().toLowerCase();
  const filtered = history.filter((h) => {
    const matchesSearch =
      !query ||
      h.outfit_name.toLowerCase().includes(query) ||
      (h.activity || "").toLowerCase().includes(query);
    const matchesActivity = !activityFilter || h.activity === activityFilter;
    const matchesMonth = !monthFilter || h.schedule_date.startsWith(monthFilter);
    return matchesSearch && matchesActivity && matchesMonth;
  });

  const groups = months
    .map((month) => ({
      month,
      entries: filtered.filter((h) => h.schedule_date.startsWith(month)),
    }))
    .filter((group) => group.entries.length > 0);

  // Stats
  const counts = {};
  history.forEach((h) => {
    counts[h.outfit_id] = counts[h.outfit_id] || { name: h.outfit_name, times: 0 };
    counts[h.outfit_id].times += 1;
  });
  const mostWorn = Object.values(counts).sort((a, b) => b.times - a.times)[0];

  if (loading) return <p className="p-8">Loading history...</p>;

  return (
    <main className="mx-auto max-w-4xl p-6">
      <section className="mb-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          Outfit History
        </p>
        <h1 className="mt-1 text-3xl font-bold text-ink">Looks you've worn</h1>
        <p className="mt-1 text-sm text-muted">
          Keep track of your outfit choices and bring back your favorites.
        </p>
      </section>

      {error && (
        <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">{error}</p>
      )}
      {message && (
        <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
          {message}
        </p>
      )}

      {history.length === 0 ? (
        <div className="rounded-3xl border border-line bg-card/80 p-10 text-center">
          <HistoryIcon size={36} className="mx-auto mb-3 text-muted" />
          <p className="font-semibold text-ink">No outfit history yet.</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
            When you mark a planned outfit as worn in the Outfit Planner, it will
            show up here.
          </p>
        </div>
      ) : (
        <>
          {/* STATS */}
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              icon={CalendarDays}
              label="Times worn"
              value={history.length}
              hint="Outfits you've marked as worn"
            />
            <StatCard
              icon={Shirt}
              label="Different outfits"
              value={Object.keys(counts).length}
              hint="Unique looks in your history"
            />
            <StatCard
              icon={Sparkles}
              label="Most worn"
              value={mostWorn ? mostWorn.name : "—"}
              hint={mostWorn ? `${mostWorn.times} time${mostWorn.times > 1 ? "s" : ""}` : ""}
            />
          </div>

          {/* SEARCH AND FILTERS */}
          <section className="mb-6 rounded-2xl border border-line/70 bg-card/80 p-4 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <Search size={18} className="text-accent" />
              <h2 className="font-bold text-ink">Search and filter</h2>
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search outfit or activity..."
                className={inputClass}
              />
              <select
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value)}
                className={inputClass}
              >
                <option value="">All activities</option>
                {activities.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
              <select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className={inputClass}
              >
                <option value="">All months</option>
                {months.map((month) => (
                  <option key={month} value={month}>
                    {formatMonth(month)}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* LIST */}
          {groups.length === 0 ? (
            <p className="rounded-2xl border border-line bg-card/80 p-6 text-center text-muted">
              No history matches your search.
            </p>
          ) : (
            <div className="space-y-8">
              {groups.map((group) => (
                <section key={group.month}>
                  <h2 className="mb-3 text-sm font-bold uppercase tracking-[0.15em] text-muted">
                    {formatMonth(group.month)}
                  </h2>
                  <div className="space-y-4">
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
        </>
      )}

      {again && (
        <WearAgainModal
          entry={again}
          onClose={() => setAgain(null)}
          onSaved={(text) => {
            setAgain(null);
            setMessage(text);
          }}
        />
      )}
    </main>
  );
}