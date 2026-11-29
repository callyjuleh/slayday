
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Shirt,
  Sparkles,
  WashingMachine,
  CheckCircle2,
  CalendarDays,
  ArrowRight,
  Clock,
  Heart,
  Plus,
  CloudSun,
  CloudRain,
  Sun,
  Cloud,
  Droplets,
  Thermometer,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import {
  getDashboard,
  getWeather,
  getItems,
} from "../services/api";

import { getWeatherOutfit } from "../utils/weatherOutfit";

// STATUS BADGE
const STATUS = {
  clean: {
    label: "Clean",
    classes: "border-status-clean text-status-clean-text",
    dot: "bg-status-clean",
  },
  worn: {
    label: "Currently Worn",
    classes: "border-status-worn text-status-worn-text",
    dot: "bg-status-worn",
  },
  laundry: {
    label: "In Laundry",
    classes: "border-status-laundry text-status-laundry-text",
    dot: "bg-status-laundry",
  },
};

function StatusBadge({ status }) {
  const current = STATUS[status] || {
    label: status || "Unknown",
    classes: "border-line text-muted",
    dot: "bg-muted",
  };

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border bg-card px-3 py-1 text-xs font-semibold ${current.classes}`}
    >
      <span className={`h-2 w-2 rounded-full ${current.dot}`} />
      {current.label}
    </span>
  );
}

function GlassCard({ children, className = "" }) {
  return (
    <div
      className={`rounded-2xl border border-line/60 bg-card/60 shadow-lg shadow-brand/5 backdrop-blur-xl ${className}`}
    >
      {children}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  iconClass = "border-brand/10 bg-brand-soft/60 text-accent",
}) {
  return (
    <GlassCard className="group p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand/10">
      <div className="mb-4 flex items-center justify-between">
        <div className={`rounded-xl border p-3 ${iconClass}`}>
          <Icon size={22} />
        </div>

        <ArrowRight
          size={17}
          className="text-muted opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100"
        />
      </div>

      <p className="text-sm font-medium text-muted">{label}</p>

      <h3 className="mt-1 text-3xl font-bold tracking-tight text-ink">
        {value}
      </h3>

      <p className="mt-2 text-xs text-muted">{description}</p>
    </GlassCard>
  );
}

// WEATHER ICON
function WeatherConditionIcon({ weather }) {
  if (weather.rainy) {
    return <CloudRain size={42} />;
  }

  if (weather.max >= 32) {
    return <Sun size={42} />;
  }

  if (weather.max < 26) {
    return <Cloud size={42} />;
  }

  return <CloudSun size={42} />;
}

// WEATHER CARD
function WeatherCard({ weather, items }) {
  if (!weather) {
    return (
      <GlassCard className="p-6">
        <p className="text-sm text-muted">
          Weather information is currently unavailable.
        </p>
      </GlassCard>
    );
  }

  const recommendation = getWeatherOutfit(
    weather,
    items,
    { activity: "Class day" }
  );

  return (
    <GlassCard className="overflow-hidden border-brand/20 p-5 md:p-6">
      <div className="grid gap-6 md:grid-cols-2">

        {/* WEATHER INFORMATION */}
        <div>
          <div className="flex items-center gap-2 text-accent">
            <CloudSun size={20} />
            <span className="text-sm font-semibold">
              Parañaque City
            </span>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <div className="text-accent">
              <WeatherConditionIcon weather={weather} />
            </div>

            <div>
              <h3 className="text-4xl font-bold text-ink">
                {Math.round((weather.max + weather.min) / 2)}°C
              </h3>

              <p className="mt-1 text-sm font-medium text-muted">
                {weather.condition || "Weather forecast"}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-4 text-sm text-muted">
            <span className="flex items-center gap-2">
              <Thermometer size={17} />
              {weather.min}° – {weather.max}°
            </span>

            <span className="flex items-center gap-2">
              <Droplets size={17} />
              {weather.rainChance ?? 0}% rain chance
            </span>
          </div>
        </div>

        {/* OUTFIT RECOMMENDATION */}
        <div className="rounded-xl border border-brand/10 bg-brand-soft/30 p-4">
          <div className="mb-3 flex items-center gap-2 text-accent">
            <Sparkles size={19} />
            <h3 className="font-bold">
              Weather-Based Outfit
            </h3>
          </div>

          <p className="mb-4 text-sm leading-relaxed text-muted">
            {recommendation.tip}
          </p>

          <div className="space-y-3">
            {recommendation.picks.map((pick) => (
              <div
                key={pick.type}
                className="flex items-center justify-between gap-3 border-b border-line/50 pb-2 last:border-0"
              >
                <span className="text-sm font-medium text-muted">
                  {pick.type}
                </span>

                <span className="text-right text-sm font-semibold text-ink">
                  {pick.item?.name || "No clean item available"}
                </span>
              </div>
            ))}
          </div>

          {recommendation.picks.every((pick) => !pick.item) && (
            <p className="mt-3 text-xs text-muted">
              Add clean clothes to your wardrobe to receive outfit suggestions.
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line/50 pt-4">
        <p className="text-xs text-muted">
          Outfit suggestions based on your clean wardrobe.
        </p>

        <Link
          to="/wardrobe"
          className="text-xs font-semibold text-accent hover:underline"
        >
          View Wardrobe
        </Link>
      </div>
    </GlassCard>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();

  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const [weather, setWeather] = useState(null);
  const [wardrobeItems, setWardrobeItems] = useState([]);
  const [weatherError, setWeatherError] = useState("");
  const [weatherLoading, setWeatherLoading] = useState(true);

  // LOAD DASHBOARD DATA
  useEffect(() => {
    getDashboard()
      .then((response) => setData(response.data))
      .catch(() => setError("Unable to load your dashboard."));
  }, []);

  // LOAD WEATHER AND WARDROBE ITEMS
  useEffect(() => {
    const loadWeather = async () => {
      try {
        setWeatherLoading(true);
        setWeatherError("");

        const [weatherResponse, itemsResponse] = await Promise.all([
          getWeather(),
          getItems(),
        ]);

        // Support either an Axios response or a directly returned object.
        const weatherData =
          weatherResponse?.data || weatherResponse;

        const dailyWeather = weatherData?.daily?.[0];

        if (!dailyWeather) {
          throw new Error("Weather forecast is unavailable.");
        }

        setWeather(dailyWeather);

        const itemData =
          itemsResponse?.data || itemsResponse;

        setWardrobeItems(
          Array.isArray(itemData)
            ? itemData
            : itemData?.items || []
        );
      } catch (err) {
        console.error("Weather loading error:", err);
        setWeatherError("Unable to load weather information.");
      } finally {
        setWeatherLoading(false);
      }
    };

    loadWeather();
  }, []);

  if (error) {
    return (
      <div className="p-8 text-center text-red-500">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-muted">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
          Preparing your wardrobe...
        </div>
      </div>
    );
  }

  const totals = data.totals || {};
  const recentItems = data.recentItems || [];
  const upcoming = data.upcoming || [];

  return (
    <main className="relative min-h-screen overflow-hidden bg-page">

      {/* DECORATIVE BACKGROUND */}
      <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-soft/50 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 -left-32 h-80 w-80 rounded-full bg-brand/10 blur-3xl" />

      <div className="relative mx-auto max-w-7xl space-y-8 p-5 md:p-8">

        {/* WELCOME SECTION */}
        <section className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-accent">
              Your personal style space
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-ink md:text-4xl">
              Hello, {user?.full_name?.split(" ")[0] || "Fashionista"}! 💗
            </h1>

            <p className="mt-2 text-muted">
              Your wardrobe, your style, your SlayDay.
            </p>
          </div>

          <Link
            to="/wardrobe"
            className="inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-hover"
          >
            <Plus size={18} />
            Add Clothing
          </Link>
        </section>

        {/* WELCOME BANNER */}
        <GlassCard className="relative overflow-hidden border-brand/20 bg-gradient-to-br from-brand-soft/70 via-card/60 to-card/40 p-6 md:p-8">
          <div className="relative z-10 max-w-xl">
            <div className="mb-3 flex items-center gap-2 text-accent">
              <Sparkles size={19} />

              <span className="text-xs font-bold uppercase tracking-[0.18em]">
                Dress up. Show up. Slay.
              </span>
            </div>

            <h2 className="text-2xl font-bold text-ink md:text-3xl">
              Make every outfit
              <span className="block text-accent">
                a statement.
              </span>
            </h2>

            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
              Keep your wardrobe organized, discover new combinations, and plan
              your next favorite look.
            </p>

            <Link
              to="/outfits"
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-brand/20 bg-card/60 px-4 py-2.5 text-sm font-semibold text-accent backdrop-blur-md transition hover:bg-brand-soft"
            >
              Explore Outfit Builder
              <ArrowRight size={17} />
            </Link>
          </div>

          <div className="pointer-events-none absolute -right-8 -top-12 rotate-12 opacity-10">
            <Heart size={220} strokeWidth={1} />
          </div>
        </GlassCard>

        {/* WEATHER SECTION */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-ink">
                Today's Weather
              </h2>

              <p className="text-sm text-muted">
                Dress according to the weather today.
              </p>
            </div>

            <Link
              to="/wardrobe"
              className="text-sm font-semibold text-accent hover:underline"
            >
              My Clothes
            </Link>
          </div>

          {weatherLoading ? (
            <GlassCard className="flex items-center justify-center gap-3 p-8">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-brand border-t-transparent" />
              <span className="text-sm text-muted">
                Loading weather...
              </span>
            </GlassCard>
          ) : weatherError ? (
            <GlassCard className="flex flex-wrap items-center justify-between gap-3 p-6">
              <p className="text-sm text-muted">
                {weatherError}
              </p>

              <button
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 rounded-lg bg-brand-soft px-4 py-2 text-sm font-semibold text-accent hover:bg-brand-soft/70"
              >
                <RefreshCw size={15} />
                Retry
              </button>
            </GlassCard>
          ) : (
            <WeatherCard
              weather={weather}
              items={wardrobeItems}
            />
          )}
        </section>

        {/* STATISTICS */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-ink">
              Wardrobe Overview
            </h2>

            <p className="text-sm text-muted">
              A little look at your closet.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard
              icon={Shirt}
              label="Total Items"
              value={totals.total ?? 0}
              description="Pieces in your wardrobe"
            />

            <StatCard
              icon={CheckCircle2}
              label="Clean"
              value={totals.clean ?? 0}
              description="Ready to wear"
              iconClass="border-status-clean bg-card text-status-clean-text"
            />

            <StatCard
              icon={Shirt}
              label="Currently Worn"
              value={totals.worn ?? 0}
              description="Currently in use"
              iconClass="border-status-worn bg-card text-status-worn-text"
            />

            <StatCard
              icon={WashingMachine}
              label="In Laundry"
              value={totals.laundry ?? 0}
              description="Waiting to be washed"
              iconClass="border-status-laundry bg-card text-status-laundry-text"
            />

            <StatCard
              icon={Sparkles}
              label="Saved Outfits"
              value={totals.outfits ?? 0}
              description="Your created looks"
            />
          </div>
        </section>

        {/* RECENT ITEMS AND UPCOMING OUTFITS */}
        <section className="grid gap-6 lg:grid-cols-2">

          {/* RECENTLY ADDED */}
          <GlassCard className="p-5 md:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Recently Added
                </h2>

                <p className="text-sm text-muted">
                  Your latest wardrobe pieces
                </p>
              </div>

              <div className="rounded-xl bg-brand-soft/60 p-2 text-accent">
                <Shirt size={21} />
              </div>
            </div>

            {recentItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-card/30 p-8 text-center">
                <Shirt size={32} className="mx-auto mb-3 text-muted" />

                <p className="font-medium text-ink">
                  Your wardrobe is waiting!
                </p>

                <p className="mt-1 text-sm text-muted">
                  Start adding your favorite clothing pieces.
                </p>

                <Link
                  to="/wardrobe"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                >
                  Add your first item
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-line/50">
                {recentItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="rounded-xl bg-brand-soft/50 p-3 text-accent">
                        <Shirt size={20} />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">
                          {item.name}
                        </p>

                        <p className="text-sm text-muted">
                          {item.type} · {item.color}
                        </p>
                      </div>
                    </div>

                    <StatusBadge status={item.status} />
                  </li>
                ))}
              </ul>
            )}

            <Link
              to="/wardrobe"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-brand/20 bg-brand-soft/30 py-3 text-sm font-semibold text-accent transition hover:bg-brand-soft/70"
            >
              View My Wardrobe
              <ArrowRight size={16} />
            </Link>
          </GlassCard>

          {/* UPCOMING OUTFITS */}
          <GlassCard className="p-5 md:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-ink">
                  Upcoming Outfits
                </h2>

                <p className="text-sm text-muted">
                  Looks planned for your days ahead
                </p>
              </div>

              <div className="rounded-xl bg-brand-soft/60 p-2 text-accent">
                <CalendarDays size={21} />
              </div>
            </div>

            {upcoming.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-card/30 p-8 text-center">
                <CalendarDays size={32} className="mx-auto mb-3 text-muted" />

                <p className="font-medium text-ink">
                  No outfits planned yet.
                </p>

                <p className="mt-1 text-sm text-muted">
                  Give your future looks a little planning.
                </p>

                <Link
                  to="/schedule"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                >
                  Plan an outfit
                  <ArrowRight size={15} />
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-line/50">
                {upcoming.map((s) => (
                  <li key={s.id} className="flex gap-3 py-4">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-brand/10 bg-brand-soft/50 text-accent">
                      <CalendarDays size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">
                        {s.outfit_name}
                      </p>

                      <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                        <Clock size={14} />

                        {new Date(
                          s.schedule_date + "T00:00:00"
                        ).toLocaleDateString(undefined, {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>

                      {s.activity && (
                        <p className="mt-1 text-xs text-accent">
                          {s.activity}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <Link
              to="/schedule"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-brand/20 bg-brand-soft/30 py-3 text-sm font-semibold text-accent transition hover:bg-brand-soft/70"
            >
              View Schedule
              <ArrowRight size={16} />
            </Link>
          </GlassCard>
        </section>
      </div>
    </main>
  );
}
