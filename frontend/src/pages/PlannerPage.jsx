import { useEffect, useState } from "react";
import {
  Plus,
  Clock,
  MoreHorizontal,
  Check,
  X,
  Sparkles,
  ArrowRight,
  AlertTriangle,
  Pencil,
  Trash2,
  RefreshCw,
  CalendarDays,
} from "lucide-react";
import {
  getSchedules,
  createSchedule,
  updateSchedule,
  markScheduleWorn,
  deleteSchedule,
  getOutfits,
  createOutfit,
  deleteOutfit,
  getItems,
  getWeather,
} from "../services/api";
import { getWeatherOutfit, ACTIVITIES } from "../utils/weatherOutfit";
import WeatherIcon from "../components/WeatherIcon";

// Gagamitin kapag wala pang forecast para sa napiling petsa
const NEUTRAL_DAY = { max: 29, min: 25, rainChance: 0, rainy: false };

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

function ForecastLine({ forecast }) {
  if (!forecast) {
    return (
      <p className="mt-2 text-xs text-muted">
        No forecast for this date yet (forecast covers the next 5 days).
      </p>
    );
  }
  return (
    <p className="mt-2 flex items-center gap-2 text-xs text-muted">
      <WeatherIcon code={forecast.code} size={16} className="text-accent" />
      {forecast.condition}, {forecast.max}°/{forecast.min}°C · Rain{" "}
      {forecast.rainChance}%
    </p>
  );
}

function ScheduleCard({
  schedule,
  today,
  forecast,
  menuOpen,
  onToggleMenu,
  onEdit,
  onWorn,
  onDelete,
}) {
  const badge = dateBadge(schedule.schedule_date);
  const isToday = schedule.schedule_date === today;
  const overdue = schedule.schedule_date < today;
  const unavailable = schedule.items.filter((i) => i.status !== "clean");
  const details = [schedule.activity, formatTime(schedule.schedule_time)]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="relative flex flex-wrap items-center gap-4 rounded-3xl border border-line bg-card/80 p-4 pr-12 shadow-sm">
      <div
        className={`flex h-20 w-16 shrink-0 flex-col items-center justify-center rounded-2xl ${
          isToday ? "bg-brand text-white" : "bg-brand-soft text-accent"
        }`}
      >
        <span className="text-[11px] font-bold tracking-wider">{badge.dow}</span>
        <span className="text-2xl font-bold">{badge.day}</span>
      </div>

      <OutfitThumb items={schedule.items} />

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-lg font-semibold text-ink">
          {schedule.outfit_name}
        </h3>

        <p className="mt-1 flex items-center gap-1 text-sm text-muted">
          <Clock size={14} />
          {details || "No activity set"}
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold ${
              overdue
                ? "border-status-laundry bg-card text-status-laundry-text"
                : "border-line bg-brand-soft text-accent"
            }`}
          >
            {overdue ? "Past date" : "Planned"}
            <Check size={13} />
          </span>

          {forecast && (
            <span className="inline-flex items-center gap-1 rounded-full border border-line bg-card px-3 py-1 text-xs text-muted">
              <WeatherIcon code={forecast.code} size={14} className="text-accent" />
              {forecast.max}°/{forecast.min}° · Rain {forecast.rainChance}%
            </span>
          )}

          {unavailable.length > 0 && (
            <span className="inline-flex items-center gap-1 text-xs text-status-laundry-text">
              <AlertTriangle size={13} />
              {unavailable.length} piece{unavailable.length > 1 ? "s" : ""} not
              clean
            </span>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onToggleMenu}
        aria-label="More actions"
        className="absolute right-3 top-3 rounded-lg p-2 text-muted hover:bg-brand-soft"
      >
        <MoreHorizontal size={20} />
      </button>

      {menuOpen && (
        <div className="absolute right-3 top-12 z-20 w-48 overflow-hidden rounded-xl border border-line bg-card shadow-lg">
          <button
            type="button"
            onClick={onEdit}
            className="flex w-full items-center gap-2 px-4 py-3 text-sm text-ink hover:bg-brand-soft"
          >
            <Pencil size={15} /> Edit plan
          </button>
          <button
            type="button"
            onClick={onWorn}
            className="flex w-full items-center gap-2 px-4 py-3 text-sm text-ink hover:bg-brand-soft"
          >
            <Check size={15} /> Mark as worn
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="flex w-full items-center gap-2 px-4 py-3 text-sm text-brand hover:bg-brand-soft"
          >
            <Trash2 size={15} /> Delete
          </button>
        </div>
      )}
    </article>
  );
}

/* ---------- PLAN MODAL ---------- */
function PlanModal({ editing, outfits, cleanItems, weather, onClose, onSaved }) {
  const isEdit = Boolean(editing);
  const activityNames = Object.keys(ACTIVITIES);

  const [mode, setMode] = useState("smart");
  const [activity, setActivity] = useState(editing?.activity || activityNames[0]);
  const [date, setDate] = useState(editing?.schedule_date || addDays(1));
  const [time, setTime] = useState(editing?.schedule_time || "");
  const [notes, setNotes] = useState(editing?.notes || "");
  const [outfitId, setOutfitId] = useState(editing ? String(editing.outfit_id) : "");
  const [result, setResult] = useState(null);
  const [offset, setOffset] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const currentMode = isEdit ? "saved" : mode;
  const activityOptions =
    activity && !activityNames.includes(activity)
      ? [activity, ...activityNames]
      : activityNames;

  const forecast = weather?.daily?.find((d) => d.date === date) || null;
  const selectedOutfit = outfits.find((o) => String(o.id) === outfitId);
  const notClean = selectedOutfit
    ? selectedOutfit.items.filter((i) => i.status !== "clean")
    : [];
  const chosenItems = result
    ? result.outfit.picks.filter((p) => p.item).map((p) => p.item)
    : [];

  function changeDate(value) {
    setDate(value);
    setResult(null);
    setOffset(0);
  }

  function changeActivity(value) {
    setActivity(value);
    setResult(null);
    setOffset(0);
  }

  function findOutfit(nextOffset = 0) {
    setError("");
    if (!date || date < todayStr()) {
      setError("Please pick today or a future date.");
      return;
    }
    if (cleanItems.length < 2) {
      setError("You need at least 2 clean items in your wardrobe first.");
      return;
    }
    const suggestion = getWeatherOutfit(forecast || NEUTRAL_DAY, cleanItems, {
      activity,
      offset: nextOffset,
    });
    setOffset(nextOffset);
    setResult({ outfit: suggestion, hasForecast: Boolean(forecast) });
  }

  async function saveSmart() {
    setError("");
    if (chosenItems.length < 2) {
      setError("Not enough clean pieces to build an outfit.");
      return;
    }

    setSaving(true);
    let createdId = null;
    try {
      const created = await createOutfit({
        name: `${activity} look · ${formatShort(date)}`,
        item_ids: chosenItems.map((i) => i.id),
      });
      createdId = created.data.id;

      await createSchedule({
        outfit_id: createdId,
        schedule_date: date,
        schedule_time: time || null,
        activity,
      });
      onSaved("Outfit planned! It was also saved in My Outfits.");
    } catch (err) {
      if (createdId) await deleteOutfit(createdId).catch(() => {});
      setError(err.response?.data?.message || "Unable to save the plan.");
    } finally {
      setSaving(false);
    }
  }

  async function saveSaved() {
    setError("");
    if (!outfitId) {
      setError("Please choose an outfit.");
      return;
    }
    if (!date || (!isEdit && date < todayStr())) {
      setError("Please pick today or a future date.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        outfit_id: Number(outfitId),
        schedule_date: date,
        schedule_time: time || null,
        activity,
        notes: notes.trim() || null,
      };
      if (isEdit) {
        await updateSchedule(editing.id, payload);
        onSaved("Plan updated!");
      } else {
        await createSchedule(payload);
        onSaved("Outfit planned!");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the plan.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl bg-card p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full border border-line p-2 text-ink hover:bg-brand-soft"
        >
          <X size={18} />
        </button>

        <div className="mb-4 inline-flex rounded-2xl bg-brand-soft p-3 text-accent">
          <Sparkles size={24} />
        </div>

        <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
          {isEdit ? "Edit plan" : "Smart recommendation"}
        </p>
        <h2 className="mt-1 text-2xl font-bold text-ink">
          {isEdit ? "Update your look" : "Plan your next slay"}
        </h2>
        <p className="mb-5 mt-1 text-sm text-muted">
          {isEdit
            ? "Change the outfit, date, or activity."
            : "Pick an activity and we'll match clean pieces to the forecast."}
        </p>

        {!isEdit && (
          <div className="mb-5 inline-flex gap-1 rounded-full border border-line bg-page p-1">
            {[
              { id: "smart", label: "Find my outfit" },
              { id: "saved", label: "My saved outfits" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id);
                  setError("");
                }}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${
                  mode === tab.id ? "bg-brand text-white" : "text-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {/* ACTIVITY */}
        <label className="mb-2 block text-sm font-medium text-ink">Activity</label>
        <select
          value={activity}
          onChange={(e) => changeActivity(e.target.value)}
          className={`${inputClass} mb-4`}
        >
          {activityOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        {/* DATE AND TIME */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-ink">
              Planned date
            </label>
            <input
              type="date"
              value={date}
              min={isEdit ? undefined : todayStr()}
              onChange={(e) => changeDate(e.target.value)}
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

        <ForecastLine forecast={forecast} />

        {/* SAVED OUTFIT MODE */}
        {currentMode === "saved" && (
          <div className="mt-4">
            <label className="mb-2 block text-sm font-medium text-ink">Outfit</label>
            {outfits.length === 0 ? (
              <p className="rounded-lg bg-brand-soft p-3 text-sm text-muted">
                No saved outfits yet. Create one in Wardrobe, My Outfits, or use
                Find my outfit.
              </p>
            ) : (
              <select
                value={outfitId}
                onChange={(e) => setOutfitId(e.target.value)}
                className={inputClass}
              >
                <option value="">Choose an outfit</option>
                {outfits.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            )}

            {notClean.length > 0 && (
              <p className="mt-2 flex items-center gap-1 text-xs text-status-laundry-text">
                <AlertTriangle size={13} />
                {notClean.map((i) => i.name).join(", ")} is not clean right now.
              </p>
            )}

            <label className="mb-2 mt-4 block text-sm font-medium text-ink">
              Notes (optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              maxLength={1000}
              placeholder="e.g. Bring an umbrella"
              className={inputClass}
            />

            <button
              type="button"
              onClick={saveSaved}
              disabled={saving}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-4 font-semibold text-white transition hover:bg-brand-hover disabled:opacity-50"
            >
              {saving ? "Saving..." : isEdit ? "Update plan" : "Save to planner"}
              <ArrowRight size={18} />
            </button>
          </div>
        )}

        {/* SMART MODE */}
        {currentMode === "smart" && !result && (
          <button
            type="button"
            onClick={() => findOutfit(0)}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-4 font-semibold text-white transition hover:bg-brand-hover"
          >
            Find my outfit
            <ArrowRight size={18} />
          </button>
        )}

        {currentMode === "smart" && result && (
          <div className="mt-5 rounded-2xl border border-line bg-page p-4">
            <p className="text-sm font-semibold text-ink">{result.outfit.tip}</p>
            {!result.hasForecast && (
              <p className="mt-1 text-xs text-muted">
                No forecast yet for this date, so this is a general suggestion.
              </p>
            )}

            <ul className="mt-3 divide-y divide-line">
              {result.outfit.picks.map(({ type, item }) => (
                <li
                  key={type}
                  className="flex items-center justify-between gap-3 py-2 text-sm"
                >
                  <span className="text-muted">{type}</span>
                  {item ? (
                    <span className="text-right font-medium text-ink">
                      {item.name}
                      <span className="text-muted"> ({item.color})</span>
                    </span>
                  ) : (
                    <span className="text-muted">
                      No clean {type.toLowerCase()}
                    </span>
                  )}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={saveSmart}
                disabled={saving}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save to planner"}
              </button>
              <button
                type="button"
                onClick={() => findOutfit(offset + 1)}
                className="flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-4 py-3 text-sm font-semibold text-accent hover:bg-brand-soft"
              >
                <RefreshCw size={15} />
                Try another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- PAGE ---------- */
export default function PlannerPage() {
  const [schedules, setSchedules] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [cleanItems, setCleanItems] = useState([]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [menuId, setMenuId] = useState(null);

  const today = todayStr();
  const forecastByDate = Object.fromEntries(
    (weather?.daily || []).map((d) => [d.date, d])
  );

  async function loadAll() {
    try {
      const [scheduleRes, outfitRes, itemRes] = await Promise.all([
        getSchedules("planned"),
        getOutfits(),
        getItems({ status: "clean" }),
      ]);
      setSchedules(scheduleRes.data);
      setOutfits(outfitRes.data);
      setCleanItems(itemRes.data);
    } catch (err) {
      setError("Unable to load your planner.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
    getWeather()
      .then((response) => setWeather(response.data))
      .catch(() => {});
  }, []);

  function openNew() {
    setEditing(null);
    setModalOpen(true);
    setMenuId(null);
  }

  function openEdit(schedule) {
    setEditing(schedule);
    setModalOpen(true);
    setMenuId(null);
  }

  function handleSaved(text) {
    setModalOpen(false);
    setEditing(null);
    setMessage(text);
    loadAll();
  }

  async function handleWorn(schedule) {
    setMenuId(null);
    if (!window.confirm(`Mark "${schedule.outfit_name}" as worn?`)) return;
    try {
      await markScheduleWorn(schedule.id);
      setMessage("Marked as worn. Its pieces are now Currently Worn.");
      loadAll();
    } catch (err) {
      setError("Unable to update the plan.");
    }
  }

  async function handleDelete(schedule) {
    setMenuId(null);
    if (!window.confirm(`Delete the plan "${schedule.outfit_name}"?`)) return;
    try {
      await deleteSchedule(schedule.id);
      setMessage("Plan deleted.");
      loadAll();
    } catch (err) {
      setError("Unable to delete the plan.");
    }
  }

  if (loading) return <p className="p-8">Loading planner...</p>;

  return (
    <main className="relative mx-auto max-w-3xl p-6">
      {menuId !== null && (
        <div className="fixed inset-0 z-10" onClick={() => setMenuId(null)} />
      )}

      <div className="relative">
        <section className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">
              Outfit Planner
            </p>
            <h1 className="mt-1 text-3xl font-bold text-ink">Your week, styled</h1>
            <p className="mt-1 text-sm text-muted">
              Plan outfits for your classes and activities, with the forecast in
              mind.
            </p>
          </div>

          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-hover"
          >
            <Plus size={18} />
            Plan an outfit
          </button>
        </section>

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {message && (
          <p className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
            {message}
          </p>
        )}

        <div className="space-y-4">
          {schedules.length === 0 && (
            <div className="rounded-3xl border border-line bg-card/80 p-8 text-center">
              <CalendarDays size={34} className="mx-auto mb-3 text-muted" />
              <p className="font-semibold text-ink">Nothing planned yet.</p>
              <p className="mt-1 text-sm text-muted">
                Plan your first outfit and match it to the weather.
              </p>
            </div>
          )}

          {schedules.map((schedule) => (
            <ScheduleCard
              key={schedule.id}
              schedule={schedule}
              today={today}
              forecast={forecastByDate[schedule.schedule_date]}
              menuOpen={menuId === schedule.id}
              onToggleMenu={() =>
                setMenuId(menuId === schedule.id ? null : schedule.id)
              }
              onEdit={() => openEdit(schedule)}
              onWorn={() => handleWorn(schedule)}
              onDelete={() => handleDelete(schedule)}
            />
          ))}

          <button
            type="button"
            onClick={openNew}
            className="flex w-full flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-line bg-card/40 p-8 text-center transition hover:bg-brand-soft/50"
          >
            <span className="rounded-full bg-brand-soft p-3 text-accent">
              <Plus size={22} />
            </span>
            <span className="font-semibold text-ink">Plan an outfit</span>
            <span className="text-xs text-muted">Choose a day and activity</span>
          </button>
        </div>
      </div>

      {modalOpen && (
        <PlanModal
          editing={editing}
          outfits={outfits}
          cleanItems={cleanItems}
          weather={weather}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
          onSaved={handleSaved}
        />
      )}
    </main>
  );
}