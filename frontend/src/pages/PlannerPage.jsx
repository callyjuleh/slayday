
import { useEffect, useMemo, useState } from "react";
import {
  Clock,
  MoreHorizontal,
  Check,
  X,
  Sparkles,
  Trash2,
  CalendarDays,
  Shirt,
  Cloud,
  Plus,
  Minus,
  RotateCw,
  RotateCcw,
  MoveUp,
  MoveDown,
} from "lucide-react";

import logo from "../assets/Glossy_Cherry_SlayDay_Wordmark.png";

import {
  getSchedules,
  createSchedule,
  markScheduleWorn,
  deleteSchedule,
  getOutfits,
  createOutfit,
  getItems,
  getWeather,
  imageUrl,
} from "../services/api";

import { getWeatherOutfit, ACTIVITIES } from "../utils/weatherOutfit";
import WeatherIcon from "../components/WeatherIcon";

const NEUTRAL_DAY = {
  max: 29,
  min: 25,
  rainChance: 0,
  rainy: false,
  condition: "Partly cloudy",
  code: 2,
};

const inputClass =
  "w-full rounded-xl border border-[#754052]/70 bg-[#24070E] px-4 py-3 text-sm text-white outline-none focus:border-[#d99aaa]";

const headingFont = "font-['Montserrat']";

const todayStr = () => {
  const d = new Date();

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);

  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const dateBadge = (value) => {
  const d = new Date(`${value}T00:00:00`);

  return {
    day: d.getDate(),
    dow: d.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase(),
  };
};

const formatTime = (value) => {
  if (!value) return "";

  const [h, m] = value.split(":").map(Number);

  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

const getImage = (item) =>
  item?.image_url ? imageUrl(item.image_url) : null;

/* ----------------------------------
   2D OUTFIT STYLING BOARD
----------------------------------- */

function OutfitCanvas({
  items = [],
  initialItems = [],
  onSave,
  saving = false,
}) {
  const [layers, setLayers] = useState(() =>
    initialItems.map((item, index) => ({
      id: `${item.id}-${index}-${Date.now()}`,
      item,
      x: 30 + (index % 3) * 110,
      y: 35 + Math.floor(index / 3) * 100,
      width: 125,
      rotation: 0,
    }))
  );

  const [selectedId, setSelectedId] = useState(null);
  const [dragging, setDragging] = useState(null);

  const selectedLayer = layers.find((layer) => layer.id === selectedId);

  function addItem(item) {
    if (!getImage(item)) return;

    const newLayer = {
      id: `${item.id}-${Date.now()}-${Math.random()}`,
      item,
      x: 35 + (layers.length % 4) * 35,
      y: 35 + (layers.length % 4) * 30,
      width: 125,
      rotation: 0,
    };

    setLayers((current) => [...current, newLayer]);
    setSelectedId(newLayer.id);
  }

  function updateSelected(updates) {
    setLayers((current) =>
      current.map((layer) =>
        layer.id === selectedId ? { ...layer, ...updates } : layer
      )
    );
  }

  function removeSelected() {
    setLayers((current) =>
      current.filter((layer) => layer.id !== selectedId)
    );

    setSelectedId(null);
  }

  function moveLayer(direction) {
    setLayers((current) => {
      const index = current.findIndex((layer) => layer.id === selectedId);

      if (index < 0) return current;

      const next = [...current];
      const target = direction === "front" ? index + 1 : index - 1;

      if (target < 0 || target >= next.length) return current;

      [next[index], next[target]] = [next[target], next[index]];

      return next;
    });
  }

  function startDrag(event, layer) {
    if (event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();

    setSelectedId(layer.id);

    setDragging({
      id: layer.id,
      startX: event.clientX,
      startY: event.clientY,
      originalX: layer.x,
      originalY: layer.y,
    });

    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function dragMove(event) {
    if (!dragging) return;

    const dx = event.clientX - dragging.startX;
    const dy = event.clientY - dragging.startY;

    setLayers((current) =>
      current.map((layer) =>
        layer.id === dragging.id
          ? {
              ...layer,
              x: Math.max(0, dragging.originalX + dx),
              y: Math.max(0, dragging.originalY + dy),
            }
          : layer
      )
    );
  }

  function stopDrag() {
    setDragging(null);
  }

  const imageItems = items.filter((item) => getImage(item));

  // Get unique clothing items currently placed on the styling board.
  const selectedItems = [
    ...new Map(
      layers.map((layer) => [layer.item.id, layer.item])
    ).values(),
  ];

  // Save manually created outfit.
  function handleSaveOutfit() {
    if (selectedItems.length < 2 || saving) return;

    const name = window.prompt("Give your outfit a name:");

    if (!name || !name.trim()) return;

    onSave?.({
      name: name.trim(),
      item_ids: selectedItems.map((item) => item.id),
    });
  }

  return (
    <section className="rounded-[24px] border border-[#713044]/60 bg-[#24070E]/65 p-5 shadow-[inset_0_3px_16px_rgba(0,0,0,0.55),0_16px_35px_rgba(0,0,0,0.22)] md:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className={`${headingFont} text-lg font-bold text-white`}>
          Style your look
        </h2>

        <span className="rounded-full border border-[#754052]/70 bg-[#521014]/40 px-3 py-1.5 text-[10px] text-[#f4dce3]">
          {layers.length} {layers.length === 1 ? "piece" : "pieces"}
        </span>
      </div>

      <div
        className="relative min-h-[430px] w-full overflow-hidden rounded-2xl border border-[#754052]/60 bg-[#21060c]/75"
        onPointerMove={dragMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onClick={() => setSelectedId(null)}
      >
        {layers.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
            <Shirt size={30} className="text-[#d99aaa]" />
            <p className="text-xs text-[#c49aa5]">
              Add pieces from your wardrobe below
            </p>
          </div>
        )}

        {layers.map((layer, index) => {
          const src = getImage(layer.item);
          const isSelected = selectedId === layer.id;

          return (
            <div
              key={layer.id}
              onPointerDown={(event) => startDrag(event, layer)}
              onClick={(event) => {
                event.stopPropagation();
                setSelectedId(layer.id);
              }}
              className={`absolute cursor-grab touch-none select-none active:cursor-grabbing ${
                isSelected
                  ? "rounded-xl outline outline-2 outline-[#d99aaa] outline-offset-2"
                  : ""
              }`}
              style={{
                left: layer.x,
                top: layer.y,
                width: layer.width,
                zIndex: index + 1,
                transform: `rotate(${layer.rotation}deg)`,
              }}
            >
              <img
                src={src}
                alt={layer.item.name}
                draggable="false"
                className="pointer-events-none h-auto max-h-[190px] w-full rounded-lg object-contain drop-shadow-lg"
              />

              {isSelected && (
                <div className="pointer-events-none absolute -bottom-6 left-0 right-0 truncate text-center text-[9px] font-semibold text-white">
                  {layer.item.name}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedLayer && (
        <div className="mt-4 rounded-xl border border-[#754052]/60 bg-[#300811]/60 p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="min-w-0 truncate text-xs font-semibold text-white">
              {selectedLayer.item.name}
            </p>

            <button
              type="button"
              onClick={removeSelected}
              className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-[10px] text-[#e5a4b5] hover:bg-white/10"
            >
              <Trash2 size={13} />
              Remove
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                updateSelected({
                  width: Math.max(65, selectedLayer.width - 10),
                })
              }
              className="rounded-lg border border-[#754052]/70 p-2 text-[#f4dce3] hover:bg-white/10"
              title="Make smaller"
            >
              <Minus size={14} />
            </button>

            <button
              type="button"
              onClick={() =>
                updateSelected({
                  width: Math.min(230, selectedLayer.width + 10),
                })
              }
              className="rounded-lg border border-[#754052]/70 p-2 text-[#f4dce3] hover:bg-white/10"
              title="Make bigger"
            >
              <Plus size={14} />
            </button>

            <button
              type="button"
              onClick={() =>
                updateSelected({
                  rotation: selectedLayer.rotation - 15,
                })
              }
              className="rounded-lg border border-[#754052]/70 p-2 text-[#f4dce3] hover:bg-white/10"
              title="Rotate left"
            >
              <RotateCcw size={14} />
            </button>

            <button
              type="button"
              onClick={() =>
                updateSelected({
                  rotation: selectedLayer.rotation + 15,
                })
              }
              className="rounded-lg border border-[#754052]/70 p-2 text-[#f4dce3] hover:bg-white/10"
              title="Rotate right"
            >
              <RotateCw size={14} />
            </button>

            <button
              type="button"
              onClick={() => moveLayer("front")}
              className="flex items-center gap-1 rounded-lg border border-[#754052]/70 px-3 py-2 text-[10px] text-[#f4dce3] hover:bg-white/10"
            >
              <MoveUp size={13} />
              Forward
            </button>

            <button
              type="button"
              onClick={() => moveLayer("back")}
              className="flex items-center gap-1 rounded-lg border border-[#754052]/70 px-3 py-2 text-[10px] text-[#f4dce3] hover:bg-white/10"
            >
              <MoveDown size={13} />
              Backward
            </button>
          </div>
        </div>
      )}

      <div className="mt-5">
        <h3 className="mb-3 text-sm font-bold text-white">
          Your wardrobe
        </h3>

        {imageItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#754052]/70 p-5 text-center">
            <Shirt size={22} className="mx-auto text-[#d99aaa]" />
            <p className="mt-2 text-xs text-[#c49aa5]">
              Your clothing items will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {imageItems.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => addItem(item)}
                className="group overflow-hidden rounded-xl border border-[#754052]/60 bg-[#300811]/60 text-left transition hover:border-[#d99aaa] hover:bg-[#521014]/60"
              >
                <div className="flex h-24 items-center justify-center overflow-hidden p-2">
                  <img
                    src={getImage(item)}
                    alt={item.name}
                    className="h-full w-full object-contain transition group-hover:scale-105"
                  />
                </div>

                <div className="flex items-center justify-between gap-1 px-2 pb-2">
                  <span className="truncate text-[9px] text-[#f4dce3]">
                    {item.name}
                  </span>
                  <Plus size={12} className="shrink-0 text-[#d99aaa]" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SAVE MANUAL OUTFIT BUTTON */}
      <div className="mt-6 border-t border-[#754052]/50 pt-5">
        <button
          type="button"
          onClick={handleSaveOutfit}
          disabled={saving || selectedItems.length < 2}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#8f2947] px-5 py-3 text-xs font-bold text-white shadow-lg transition hover:bg-[#a83a59] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Check size={15} />
          {saving ? "Saving Outfit..." : "Save Outfit"}
        </button>

        <p className="mt-2 text-center text-[10px] text-[#c49aa5]">
          Add at least 2 clothing pieces to save your look.
        </p>
      </div>
    </section>
  );
}

/* ----------------------------------
   WEATHER FORECAST
----------------------------------- */

function ForecastCard({ forecast, loading, location }) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-[#8d4a5d]/55 bg-[#521014]/35 p-4 text-xs text-[#d7bbc3]">
        <Cloud size={18} className="mb-2 text-[#d99aaa]" />
        Fetching live weather forecast...
      </div>
    );
  }

  if (!forecast) {
    return (
      <div className="rounded-2xl border border-[#8d4a5d]/55 bg-[#521014]/35 p-4 text-xs text-[#e5a4b5]">
        Weather forecast is currently unavailable. Please try again later.
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-[#8d4a5d]/55 bg-[#521014]/35 p-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#7d2942]/55 text-[#f4dce3]">
          <WeatherIcon code={forecast.code} size={23} />
        </div>

        <div className="min-w-0">
          <p className="text-[9px] uppercase tracking-wider text-[#d6a9b6]">
            Live weather forecast
            {location?.name ? ` · ${location.name}` : ""}
          </p>

          <p className="text-sm font-semibold text-white">
            {forecast.condition}
          </p>

          <p className="mt-1 text-[10px] text-[#d7bbc3]">
            {forecast.rainChance > 0
              ? `${forecast.rainChance}% chance of rain`
              : "No rain expected"}
          </p>

          <p className="mt-1 text-[10px] text-[#d7bbc3]">
            Low: {forecast.min}°C
          </p>
        </div>
      </div>

      <p className="shrink-0 text-2xl font-extrabold text-white">
        {forecast.max}°C
      </p>
    </div>
  );
}

/* ----------------------------------
   RECOMMENDATION MODAL
----------------------------------- */

function RecommendationModal({
  result,
  forecast,
  weatherLoading,
  location,
  onClose,
  onSave,
  onSchedule,
  saving,
}) {
  if (!result) return null;

  const picks = result.outfit.picks.filter((p) => p.item);

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-[530px] overflow-y-auto rounded-[24px] border border-[#8c4659]/70 bg-gradient-to-b from-[#3a0912] to-[#24040a] p-5 shadow-[inset_0_2px_18px_rgba(0,0,0,.45),0_25px_70px_rgba(0,0,0,.55)] md:p-6">
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 rounded-full border border-[#a96b7d]/50 p-2 text-[#f4dce3] hover:bg-white/10"
        >
          <X size={17} />
        </button>

        <h2 className={`${headingFont} pr-12 text-xl font-extrabold text-white md:text-2xl`}>
          Outfit Recommendations
        </h2>

        <div className="mt-5">
          <ForecastCard
            forecast={forecast}
            loading={weatherLoading}
            location={location}
          />
        </div>

        <h3 className="mb-2 mt-5 text-sm font-bold text-white">
          Your recommended look
        </h3>

        <div className="divide-y divide-[#6e293b]/40 rounded-xl bg-[#300811]/35 px-2">
          {picks.map(({ type, item }) => (
            <div
              key={`${type}-${item.id}`}
              className="flex items-center justify-between gap-3 py-3"
            >
              <p className="truncate text-xs font-semibold text-[#fff4f6]">
                {item.name}
              </p>

              <span className="shrink-0 rounded-full bg-[#713044]/55 px-3 py-1 text-[9px] uppercase text-[#f1dce2]">
                {type}
              </span>
            </div>
          ))}
        </div>

        {result.outfit.tip && (
          <p className="mt-3 text-[10px] leading-relaxed text-[#d5b7c0]">
            {result.outfit.tip}
          </p>
        )}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded-full border border-[#9b6172]/60 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
          >
            Not now
          </button>

          <button
            onClick={onSave}
            disabled={saving || picks.length < 2}
            className="rounded-full bg-[#8f2947] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#a83a59] disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save outfit"}
          </button>

          <button
            onClick={onSchedule}
            disabled={saving || picks.length < 2}
            className="rounded-full border border-[#b77a8a]/70 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-50"
          >
            Schedule your fit
          </button>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------
   SCHEDULE MODAL
----------------------------------- */

function ScheduleRecommendationModal({ onClose, onConfirm, saving }) {
  const [date, setDate] = useState(addDays(1));
  const [time, setTime] = useState("");
  const [activity, setActivity] = useState(
    Object.keys(ACTIVITIES)[0] || "Casual"
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl border border-[#8c4659]/70 bg-gradient-to-b from-[#3a0912] to-[#24040a] p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">
            Schedule your fit
          </h3>

          <button
            onClick={onClose}
            className="rounded-full border border-white/20 p-2 text-white"
          >
            <X size={16} />
          </button>
        </div>

        <label className="mb-2 block text-xs text-[#e5cbd2]">
          Date
        </label>

        <input
          type="date"
          min={todayStr()}
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={`${inputClass} mb-4`}
        />

        <label className="mb-2 block text-xs text-[#e5cbd2]">
          Time (optional)
        </label>

        <input
          type="time"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className={`${inputClass} mb-4`}
        />

        <label className="mb-2 block text-xs text-[#e5cbd2]">
          Activity
        </label>

        <select
          value={activity}
          onChange={(e) => setActivity(e.target.value)}
          className={`${inputClass} mb-5`}
        >
          {Object.keys(ACTIVITIES).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <button
          disabled={saving || !date}
          onClick={() => onConfirm({ date, time, activity })}
          className="w-full rounded-xl bg-[#8f2947] px-4 py-3 text-sm font-bold text-white hover:bg-[#a83a59] disabled:opacity-50"
        >
          {saving ? "Scheduling..." : "Confirm schedule"}
        </button>
      </div>
    </div>
  );
}

/* ----------------------------------
   SCHEDULE CARD
----------------------------------- */

function ScheduleCard({
  schedule,
  today,
  menuOpen,
  onToggleMenu,
  onWorn,
  onDelete,
}) {
  const badge = dateBadge(schedule.schedule_date);
  const overdue = schedule.schedule_date < today;

  const details = [
    schedule.activity,
    formatTime(schedule.schedule_time),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="relative flex items-center gap-4 rounded-2xl border border-[#713044]/55 bg-[#24070E]/65 p-4 pr-12 shadow-[inset_0_2px_12px_rgba(0,0,0,.3)]">
      <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#521014]/70 text-white">
        <span className="text-[9px] font-bold">{badge.dow}</span>
        <span className="text-2xl font-bold">{badge.day}</span>
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-semibold text-white">
          {schedule.outfit_name}
        </h3>

        <p className="mt-1 flex items-center gap-1 text-xs text-[#c3a5ad]">
          <Clock size={13} />
          {details || "No activity set"}
        </p>

        <span className="mt-2 inline-flex rounded-full border border-[#9a5267]/60 px-2.5 py-1 text-[9px] text-[#f0dce2]">
          {overdue ? "Past date" : "Planned"}
        </span>
      </div>

      <button
        onClick={onToggleMenu}
        aria-label="More actions"
        className="absolute right-3 top-3 rounded-lg p-2 text-[#d7b5bf] hover:bg-white/10"
      >
        <MoreHorizontal size={18} />
      </button>

      {menuOpen && (
        <div className="absolute right-3 top-11 z-20 w-44 overflow-hidden rounded-xl border border-[#713044] bg-[#300811] shadow-xl">
          <button
            onClick={onWorn}
            className="flex w-full items-center gap-2 px-4 py-3 text-left text-xs text-white hover:bg-white/10"
          >
            <Check size={14} />
            Mark as worn
          </button>

          <button
            onClick={onDelete}
            className="flex w-full items-center gap-2 px-4 py-3 text-left text-xs text-[#e5a4b5] hover:bg-white/10"
          >
            <Trash2 size={14} />
            Delete
          </button>
        </div>
      )}
    </article>
  );
}

/* ----------------------------------
   MAIN PLANNER PAGE
----------------------------------- */

export default function PlannerPage() {
  const [activeTab, setActiveTab] = useState("planner");
  const [schedules, setSchedules] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [cleanItems, setCleanItems] = useState([]);
  const [allItems, setAllItems] = useState([]);
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [menuId, setMenuId] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [recommendationForecast, setRecommendationForecast] = useState(null);
  const [saving, setSaving] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [activity, setActivity] = useState(
    Object.keys(ACTIVITIES)[0] || "Casual"
  );

  const today = todayStr();

  const forecastByDate = useMemo(
    () =>
      Object.fromEntries(
        (weather?.daily || []).map((d) => [d.date, d])
      ),
    [weather]
  );

  const todayForecast =
    forecastByDate[today] || weather?.daily?.[0] || null;

  async function loadAll() {
    try {
      const [scheduleRes, outfitRes, cleanRes, allRes] =
        await Promise.all([
          getSchedules("planned"),
          getOutfits(),
          getItems({ status: "clean" }),
          getItems(),
        ]);

      setSchedules(scheduleRes.data || []);
      setOutfits(outfitRes.data || []);
      setCleanItems(cleanRes.data || []);
      setAllItems(allRes.data || []);
    } catch (err) {
      console.error("Planner loading error:", err);
      setError("Unable to load your planner. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  // Save a manually created outfit from the styling board.
  async function saveCustomOutfit({ name, item_ids }) {
    if (!name || item_ids.length < 2) {
      setError("Please add at least 2 clothing pieces.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await createOutfit({
        name,
        item_ids,
      });

      setOutfits((current) => [
        ...current,
        response.data,
      ]);

      setMessage(`"${name}" has been saved to My Outfits!`);
    } catch (err) {
      console.error("Save custom outfit error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save your outfit. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    loadAll();

    getWeather()
      .then((response) => {
        setWeather(response.data);
      })
      .catch((err) => {
        console.error("Weather fetch error:", err);
        setWeather(null);
      })
      .finally(() => {
        setWeatherLoading(false);
      });
  }, []);

  function generateRecommendation() {
    setError("");
    setMessage("");

    if (cleanItems.length < 2) {
      setError("You need at least 2 clean items in your wardrobe first.");
      return;
    }

    const forecast = todayForecast;

    const outfit = getWeatherOutfit(
      forecast || NEUTRAL_DAY,
      cleanItems,
      { activity, offset: 0 }
    );

    setRecommendation({ outfit });
    setRecommendationForecast(forecast);
  }

  async function saveRecommendation() {
    if (!recommendation) return;

    const chosen = recommendation.outfit.picks
      .filter((p) => p.item)
      .map((p) => p.item);

    if (chosen.length < 2) {
      setError("Not enough clean pieces to save this outfit.");
      return;
    }

    setSaving(true);

    try {
      const response = await createOutfit({
        name: `${activity} look · ${new Date().toLocaleDateString()}`,
        item_ids: chosen.map((i) => i.id),
      });

      setOutfits((current) => [...current, response.data]);
      setMessage("Outfit saved to My Outfits.");
      setRecommendation(null);
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message || "Unable to save this outfit."
      );
    } finally {
      setSaving(false);
    }
  }

  async function scheduleRecommendation({
    date,
    time,
    activity: selectedActivity,
  }) {
    if (!recommendation) return;

    const chosen = recommendation.outfit.picks
      .filter((p) => p.item)
      .map((p) => p.item);

    if (chosen.length < 2) return;

    setSaving(true);

    try {
      const response = await createOutfit({
        name: `${selectedActivity} look · ${new Date(`${date}T00:00:00`).toLocaleDateString()}`,
        item_ids: chosen.map((i) => i.id),
      });

      await createSchedule({
        outfit_id: response.data.id,
        schedule_date: date,
        schedule_time: time || null,
        activity: selectedActivity,
      });

      setRecommendation(null);
      setScheduleModalOpen(false);
      setMessage("Your recommended outfit has been scheduled.");

      await loadAll();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message || "Unable to schedule this outfit."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleWorn(schedule) {
    setMenuId(null);

    if (!window.confirm(`Mark "${schedule.outfit_name}" as worn?`)) return;

    try {
      await markScheduleWorn(schedule.id);
      setMessage("Marked as worn.");
      await loadAll();
    } catch (err) {
      console.error(err);
      setError("Unable to update the plan.");
    }
  }

  async function handleDelete(schedule) {
    setMenuId(null);

    if (!window.confirm(`Delete the plan "${schedule.outfit_name}"?`)) return;

    try {
      await deleteSchedule(schedule.id);
      setMessage("Plan deleted.");
      await loadAll();
    } catch (err) {
      console.error(err);
      setError("Unable to delete the plan.");
    }
  }

  const recommendedItems =
    recommendation?.outfit?.picks
      ?.filter((pick) => pick.item)
      .map((pick) => pick.item) || [];

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col bg-[#1b0309]">
        <div className="flex flex-1 items-center justify-center p-8">
          <p className="text-sm text-[#d7b5bf]">
            Loading planner...
          </p>
        </div>

        <footer className="w-full border-t border-[#713044]/50 bg-[#24040A]/90 backdrop-blur-xl">
          <div className="mx-auto flex min-h-[76px] max-w-7xl flex-col items-center justify-between gap-3 px-6 py-4 sm:flex-row sm:px-10">
            <img
              src={logo}
              alt="SlayDay"
              className="h-10 w-auto object-contain"
            />

            <p className="text-center text-[11px] tracking-wide text-[#c3a5ad]">
              © {new Date().getFullYear()} SlayDay. All rights reserved.
            </p>
          </div>
        </footer>
      </main>
    );
  }

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-5 pb-16 pt-8 font-['Poppins'] md:px-8">
      {menuId !== null && (
        <button
          type="button"
          aria-label="Close actions menu"
          className="fixed inset-0 z-10 cursor-default"
          onClick={() => setMenuId(null)}
        />
      )}

      <div className="mb-7">
        <h1 className={`${headingFont} text-2xl font-extrabold tracking-tight text-white md:text-3xl`}>
          Make your Fit Always Slay
        </h1>
      </div>

      {error && (
        <p className="mb-4 rounded-xl border border-red-300/20 bg-red-950/50 p-3 text-xs text-red-200">
          {error}
        </p>
      )}

      {message && (
        <div className="mb-4 flex items-center justify-between rounded-xl border border-[#8d4a5d]/50 bg-[#521014]/40 p-3 text-xs text-[#f4dce3]">
          {message}

          <button
            onClick={() => setMessage("")}
            aria-label="Dismiss"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="flex-1">
        {/* PAGE TABS */}
        <div className="mb-6 flex gap-2 border-b border-[#713044]/50 pb-3">
          <button
            onClick={() => setActiveTab("planner")}
            className={`rounded-full px-5 py-2 text-xs font-semibold transition ${
              activeTab === "planner"
                ? "bg-[#713044] text-white"
                : "text-[#d8b8c1] hover:bg-white/5"
            }`}
          >
            Outfit Planner
          </button>

          <button
            onClick={() => setActiveTab("recommendations")}
            className={`rounded-full px-5 py-2 text-xs font-semibold transition ${
              activeTab === "recommendations"
                ? "bg-[#713044] text-white"
                : "text-[#d8b8c1] hover:bg-white/5"
            }`}
          >
            Recommendations
          </button>
        </div>

        {activeTab === "planner" ? (
          <div className="space-y-6">
            <OutfitCanvas
              items={allItems}
              onSave={saveCustomOutfit}
              saving={saving}
            />

            <section className="flex flex-wrap items-center justify-between gap-3">
              <h2 className={`${headingFont} text-lg font-bold text-white`}>
                Your planned outfits
              </h2>
            </section>

            {schedules.length === 0 ? (
              <div className="rounded-2xl border border-[#713044]/60 bg-[#24070E]/65 p-8 text-center">
                <CalendarDays
                  size={30}
                  className="mx-auto mb-3 text-[#d99aaa]"
                />

                <p className="text-sm font-semibold text-white">
                  Nothing planned yet.
                </p>

                <button
                  onClick={() => setActiveTab("recommendations")}
                  className="mt-4 rounded-full bg-[#8f2947] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#a83a59]"
                >
                  Get outfit recommendation
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {schedules.map((s) => (
                  <ScheduleCard
                    key={s.id}
                    schedule={s}
                    today={today}
                    menuOpen={menuId === s.id}
                    onToggleMenu={() =>
                      setMenuId(menuId === s.id ? null : s.id)
                    }
                    onWorn={() => handleWorn(s)}
                    onDelete={() => handleDelete(s)}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          <section className="space-y-5">
            <h2 className={`${headingFont} text-xl font-extrabold text-white`}>
              Outfit Recommendations
            </h2>

            <div className="rounded-2xl border border-[#713044]/60 bg-[#24070E]/65 p-4 md:p-5">
              <label className="mb-2 block text-xs font-semibold text-[#f2dfe5]">
                What are you dressing for?
              </label>

              <div className="flex flex-wrap gap-2">
                {Object.keys(ACTIVITIES).map((name) => (
                  <button
                    key={name}
                    onClick={() => setActivity(name)}
                    className={`rounded-full border px-4 py-2 text-[10px] font-semibold ${
                      activity === name
                        ? "border-[#b77a8a] bg-[#713044] text-white"
                        : "border-[#754052]/70 text-[#d8b8c1] hover:bg-white/5"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>

              <button
                onClick={generateRecommendation}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#8f2947] px-5 py-3 text-xs font-bold text-white hover:bg-[#a83a59]"
              >
                <Sparkles size={15} />
                Generate my outfit
              </button>
            </div>

            <OutfitCanvas
              key={
                recommendation
                  ? "recommended-outfit"
                  : "empty-recommendation"
              }
              items={allItems}
              initialItems={recommendedItems}
              onSave={saveCustomOutfit}
              saving={saving}
            />

            {recommendation && (
              <div className="flex justify-end">
                <button
                  onClick={() => setRecommendation({ ...recommendation })}
                  className="inline-flex items-center gap-2 rounded-full border border-[#9a5267]/70 px-4 py-2.5 text-xs font-semibold text-[#f4dce3] hover:bg-white/10"
                >
                  View outfit recommendation
                </button>
              </div>
            )}
          </section>
        )}
      </div>

      {/* SLAYDAY GLOBAL FOOTER */}
      <footer className="mt-12 w-full border-t border-[#713044]/50 bg-[#24040A]/90 backdrop-blur-xl">
        <div className="mx-auto flex min-h-[76px] max-w-7xl flex-col items-center justify-between gap-3 px-6 py-4 sm:flex-row sm:px-10">
          <img
            src={logo}
            alt="SlayDay"
            className="h-10 w-auto object-contain"
          />

          <p className="text-center text-[11px] tracking-wide text-[#c3a5ad]">
            © {new Date().getFullYear()} SlayDay. All rights reserved.
          </p>
        </div>
      </footer>

      {/* FLOATING OUTFIT RECOMMENDATION BUTTON */}
      <button
        onClick={() =>
          setActiveTab(
            activeTab === "recommendations" ? "planner" : "recommendations"
          )
        }
        className="fixed bottom-7 right-7 z-40 flex items-center gap-2 rounded-full border border-[#754052]/70 bg-[#713044] px-5 py-3 text-xs font-bold text-white shadow-xl transition hover:bg-[#8f2947]"
      >
        <Sparkles size={16} />
        {activeTab === "recommendations" ? "Outfit Planner" : "Outfit Reco"}
      </button>

      {recommendation && (
        <RecommendationModal
          result={recommendation}
          forecast={recommendationForecast}
          weatherLoading={weatherLoading}
          location={weather?.location}
          onClose={() => setRecommendation(null)}
          onSave={saveRecommendation}
          onSchedule={() => setScheduleModalOpen(true)}
          saving={saving}
        />
      )}

      {scheduleModalOpen && (
        <ScheduleRecommendationModal
          onClose={() => setScheduleModalOpen(false)}
          onConfirm={scheduleRecommendation}
          saving={saving}
        />
      )}
    </main>
  );
}
