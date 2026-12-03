import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Shirt,
  Sparkles,
  CalendarDays,
  Clock3,
  CloudSun,
  CloudRain,
  Sun,
  Cloud,
  Droplets,
  Thermometer,
  Footprints,
  PanelsTopLeft,
  CalendarPlus,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getDashboard, getWeather, getItems } from "../services/api";
import { getWeatherOutfit } from "../utils/weatherOutfit";
import logo from "../assets/Glossy_Cherry_SlayDay_Wordmark.png";

const statusLabels = {
  clean: "Clean",
  worn: "Currently Worn",
  laundry: "In Laundry",
};

function Panel({ children, className = "" }) {
  return (
    <section
      className={`rounded-xl border border-white/[0.09] bg-[#1b080d]/75 shadow-[0_12px_35px_rgba(0,0,0,0.16)] ${className}`}
    >
      {children}
    </section>
  );
}

function WeatherSymbol({ weather }) {
  if (weather.rainy) return <CloudRain size={36} />;
  if (weather.max >= 32) return <Sun size={36} />;
  if (weather.max < 26) return <Cloud size={36} />;
  return <CloudSun size={36} />;
}

function Stat({ label, value }) {
  return (
    <div className="min-w-0 rounded-lg border border-white/[0.09] bg-[#21090f]/70 px-3 py-3">
      <p className="truncate text-[10px] text-[#b99ba1]">{label}</p>
      <p className="mt-1 text-xl font-semibold text-[#fff0f2]">
        {value}
      </p>
    </div>
  );
}

function ClothingSymbol({ type }) {
  if (type === "Bottom") return <PanelsTopLeft size={19} />;
  if (type === "Shoes") return <Footprints size={19} />;
  return <Shirt size={19} />;
}

function StatusDot({ status }) {
  const dotColor =
    status === "clean"
      ? "bg-emerald-400"
      : status === "worn"
      ? "bg-amber-300"
      : "bg-rose-400";

  return (
    <span className={`inline-block h-1.5 w-1.5 rounded-full ${dotColor}`} />
  );
}

function WeatherCard({ weather, items, loading, error }) {
  if (loading) {
    return (
      <Panel className="flex min-h-28 items-center justify-center gap-2 px-5 py-6 text-xs text-[#c6aeb3]">
        Loading today's weather...
      </Panel>
    );
  }

  if (error || !weather) {
    return (
      <Panel className="px-5 py-5 text-xs text-[#c6aeb3]">
        {error || "Weather information is unavailable."}
      </Panel>
    );
  }

  const recommendation = getWeatherOutfit(weather, items, {
    activity: "Class day",
  });

  const temperature = Math.round(
    (Number(weather.max) + Number(weather.min)) / 2
  );

  return (
    <Panel className="grid gap-4 p-4 sm:grid-cols-[0.9fr_1.1fr] sm:p-5">
      <div className="flex flex-col justify-center">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#873044]/50 bg-[#350e19]/70 px-3 py-1 text-[9px] text-[#f2a5b3]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e36b83]" />
          Parañaque City
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div className="text-[#f08ca0]">
            <WeatherSymbol weather={weather} />
          </div>

          <div>
            <p className="text-[27px] font-semibold text-[#fff1f3]">
              {temperature}°C
            </p>
            <p className="text-[10px] text-[#c6aeb3]">
              {weather.condition || "Current forecast"}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-3 text-[9px] text-[#c6aeb3]">
          <span>
            <Thermometer size={11} className="inline" />{" "}
            {weather.min}° – {weather.max}°
          </span>

          <span>
            <Droplets size={11} className="inline" />{" "}
            {weather.rainChance ?? 0}% rain chance
          </span>
        </div>
      </div>

      <div className="rounded-lg border border-white/[0.07] bg-[#16060a]/75 p-3">
        <div className="mb-2 flex items-center gap-2 text-[#f0a0b0]">
          <Sparkles size={13} />
          <h3 className="text-[10px] font-semibold text-[#f7dce1]">
            Weather-Based Outfit
          </h3>
        </div>

        <p className="mb-2 text-[9px] text-[#b99ba1]">
          {recommendation.tip}
        </p>

        <div className="space-y-1.5">
          {recommendation.picks.map((pick) => (
            <div
              key={pick.type}
              className="flex items-center justify-between gap-2 border-b border-white/[0.06] pb-1.5 last:border-0"
            >
              <span className="text-[9px] text-[#a98c93]">
                {pick.type}
              </span>

              <span className="truncate text-right text-[9px] text-[#f4dce1]">
                {pick.item?.name || "No clean item available"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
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

  useEffect(() => {
    getDashboard()
      .then((response) => setData(response.data))
      .catch(() => setError("Unable to load your dashboard."));
  }, []);

  useEffect(() => {
    let active = true;

    async function loadWeather() {
      try {
        const [weatherResponse, itemsResponse] = await Promise.all([
          getWeather(),
          getItems(),
        ]);

        const weatherData = weatherResponse?.data || weatherResponse;
        const dailyWeather = weatherData?.daily?.[0];

        if (!dailyWeather) {
          throw new Error("Weather forecast is unavailable.");
        }

        const itemData = itemsResponse?.data || itemsResponse;

        if (!active) return;

        setWeather(dailyWeather);
        setWardrobeItems(
          Array.isArray(itemData)
            ? itemData
            : itemData?.items || []
        );
      } catch {
        if (active) {
          setWeatherError("Unable to load weather information.");
        }
      } finally {
        if (active) setWeatherLoading(false);
      }
    }

    loadWeather();

    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#19070c] px-5 text-sm text-rose-300">
        {error}
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center gap-3 bg-[#19070c] text-xs text-[#c6aeb3]">
        Preparing your wardrobe...
      </main>
    );
  }

  const totals = data.totals || {};
  const recentItems = (data.recentItems || []).slice(0, 3);
  const upcoming = data.upcoming || [];

  const firstName =
    user?.full_name?.trim()?.split(/\s+/)[0] || "Julie";

  return (
    <main className="relative flex min-h-[calc(100vh-48px)] flex-col overflow-hidden bg-[#19070c] text-[#fff0f2]">

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(116,22,38,0.48),transparent_55%),radial-gradient(ellipse_at_100%_65%,rgba(74,10,25,0.25),transparent_45%)]" />

      <div className="relative mx-auto w-full max-w-6xl flex-1 px-5 pb-7 pt-6 sm:px-8 sm:pt-7 lg:px-10">

        {/* Welcome */}
        <header className="mb-5">
          <h1 className="font-serif text-[27px] font-bold tracking-tight text-[#fff1f3] sm:text-[32px]">
            SlayDay, {firstName}!
          </h1>
        </header>

        {/* Today's Weather */}
        <section className="mb-5">
          <h2 className="mb-2 text-[11px] font-semibold text-[#f6e5e8]">
            Today's Weather
          </h2>

          <WeatherCard
            weather={weather}
            items={wardrobeItems}
            loading={weatherLoading}
            error={weatherError}
          />
        </section>

        {/* Wardrobe Overview */}
        <section className="mb-5">
          <h2 className="mb-2 text-[11px] font-semibold text-[#f6e5e8]">
            Wardrobe Overview
          </h2>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Stat label="Total Items" value={totals.total ?? 0} />
            <Stat label="Clean" value={totals.clean ?? 0} />
            <Stat label="Currently Worn" value={totals.worn ?? 0} />
            <Stat label="In Laundry" value={totals.laundry ?? 0} />
            <Stat label="Saved Outfits" value={totals.outfits ?? 0} />
          </div>
        </section>

        {/* Recently Added and Upcoming Outfits */}
        <section className="grid gap-3 md:grid-cols-[1.55fr_1fr]">

          {/* Recently Added */}
          <Panel className="p-3.5 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[11px] font-semibold text-[#f8e9ec]">
                Recently Added
              </h2>

              <Link
                to="/wardrobe"
                className="text-[9px] font-medium text-[#e98da0] hover:text-white"
              >
                View all
              </Link>
            </div>

            {recentItems.length === 0 ? (
              <div className="flex min-h-[92px] flex-col items-center justify-center rounded-lg border border-dashed border-white/10 bg-[#16060a]/55 px-3 py-4 text-center">
                <Shirt size={20} className="mb-2 text-[#d47a8d]" />

                <p className="text-[10px] font-medium text-[#f3dce1]">
                  Your wardrobe is waiting!
                </p>

                <Link
                  to="/wardrobe"
                  className="mt-1 text-[9px] text-[#e98da0] hover:text-white"
                >
                  Add your first item
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {recentItems.map((item) => (
                  <Link
                    key={item.id}
                    to="/wardrobe"
                    className="group min-w-0 rounded-lg border border-white/[0.08] bg-[#16060a]/65 p-2 transition hover:border-[#9b4054] hover:bg-[#260b13]"
                  >
                    <div className="mb-2 flex h-[54px] items-center justify-center rounded-md border border-white/[0.05] bg-[#21090f] text-[#d77b8e]">
                      <ClothingSymbol type={item.type} />
                    </div>

                    <p className="truncate text-[9px] font-semibold text-[#f6e5e8]">
                      {item.name}
                    </p>

                    <p className="mt-0.5 truncate text-[8px] text-[#a98c93]">
                      {item.type}
                    </p>

                    <div className="mt-1.5 flex items-center gap-1 text-[8px] text-[#c6aeb3]">
                      <StatusDot status={item.status} />
                      {statusLabels[item.status] || item.status || "Unknown"}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          {/* Upcoming Outfits */}
          <Panel className="flex flex-col p-3.5 sm:p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[11px] font-semibold text-[#f8e9ec]">
                Upcoming Outfits
              </h2>

              <CalendarDays size={14} className="text-[#d77b8e]" />
            </div>

            {upcoming.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-white/[0.08] bg-[#16060a]/55 px-3 py-4 text-center">

                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full border border-[#7e3042]/60 bg-[#2b0c16] text-[#e98da0]">
                  <CalendarPlus size={14} />
                </div>

                <p className="text-[10px] font-semibold text-[#f3dce1]">
                  Plan your outfits ahead!
                </p>

                <p className="mt-1 max-w-[210px] text-[8px] leading-relaxed text-[#a98c93]">
                  Prepare your looks for the next few days and keep your wardrobe organized.
                </p>

                <Link
                  to="/schedule"
                  className="mt-3 rounded-md border border-[#a9475b]/60 bg-[#541526] px-3 py-1.5 text-[9px] font-semibold text-[#ffe9ed] transition hover:bg-[#702035]"
                >
                  Schedule Outfit
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                {upcoming.slice(0, 2).map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-lg border border-white/[0.07] bg-[#16060a]/60 p-2.5"
                  >
                    <p className="truncate text-[10px] font-semibold text-[#f3dce1]">
                      {plan.outfit_name}
                    </p>

                    <p className="mt-1 flex items-center gap-1 text-[9px] text-[#a98c93]">
                      <Clock3 size={11} />

                      {new Date(
                        plan.schedule_date + "T00:00:00"
                      ).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}

                      {plan.activity ? ` · ${plan.activity}` : ""}
                    </p>
                  </div>
                ))}

                <Link
                  to="/schedule"
                  className="mt-1 inline-flex w-full items-center justify-center rounded-md border border-[#a9475b]/50 py-1.5 text-[9px] font-semibold text-[#e98da0] hover:bg-[#3a101c]"
                >
                  View Schedule
                </Link>
              </div>
            )}
          </Panel>
        </section>
      </div>
     
      {/* Footer */}
      <footer className="relative mt-auto border-t border-white/10 bg-[#24040A]/80 backdrop-blur-md">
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
    </main>
  );
}``