
import { useEffect, useState } from "react";
import WeatherIcon from "../components/WeatherIcon";
import {
  CloudSun,
  Sun,
  Cloud,
  CloudRain,
  CloudDrizzle,
  Wind,
  Droplets,
  Thermometer,
  MapPin,
  LoaderCircle,
} from "lucide-react";

export default function WeatherPage() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Default location: Parañaque City
  const latitude = 14.4793;
  const longitude = 121.0198;

  async function fetchWeather() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FManila&forecast_days=7`
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve weather information.");
      }

      const data = await response.json();
      setWeather(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchWeather();
  }, []);

  function getWeatherDescription(code) {
    if (code === 0) return "Clear Sky";
    if ([1, 2].includes(code)) return "Partly Cloudy";
    if (code === 3) return "Overcast";
    if ([45, 48].includes(code)) return "Foggy";
    if ([51, 53, 55, 56, 57].includes(code)) return "Drizzle";
    if ([61, 63, 65, 66, 67].includes(code)) return "Rainy";
    if ([71, 73, 75, 77].includes(code)) return "Snowy";
    if ([80, 81, 82].includes(code)) return "Rain Showers";
    if ([85, 86].includes(code)) return "Snow Showers";
    if ([95, 96, 99].includes(code)) return "Thunderstorm";
    return "Unknown";
  }

  function getWeatherIcon(code) {
    if (code === 0) return Sun;
    if ([1, 2, 3].includes(code)) return CloudSun;
    if ([45, 48].includes(code)) return Cloud;
    if ([51, 53, 55, 56, 57].includes(code)) return CloudDrizzle;
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return CloudRain;
    if ([95, 96, 99].includes(code)) return CloudRain;
    return Cloud;
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-3">
        <LoaderCircle className="animate-spin" />
        Loading weather...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500">{error}</p>
        <button
          onClick={fetchWeather}
          className="mt-4 rounded-lg bg-brand px-4 py-2 text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  const current = weather.current;
  const currentIcon = getWeatherIcon(current.weather_code);
  const CurrentIcon = currentIcon;

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold text-accent">Weather</h1>
        <p className="mt-1 text-muted">
          Check the weather before planning your outfit.
        </p>
      </div>

      <section className="rounded-2xl bg-card p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="mb-3 flex items-center gap-2 text-muted">
              <MapPin size={18} />
              Parañaque City, Philippines
            </div>

            <h2 className="text-6xl font-bold">
              {Math.round(current.temperature_2m)}°C
            </h2>

            <p className="mt-2 text-lg text-muted">
              {getWeatherDescription(current.weather_code)}
            </p>
          </div>

          <CurrentIcon size={100} className="text-accent" />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-card p-5 shadow-sm">
          <Thermometer className="mb-3 text-accent" />
          <p className="text-sm text-muted">Feels Like</p>
          <h3 className="text-2xl font-bold">
            {Math.round(current.apparent_temperature)}°C
          </h3>
        </div>

        <div className="rounded-xl bg-card p-5 shadow-sm">
          <Droplets className="mb-3 text-accent" />
          <p className="text-sm text-muted">Humidity</p>
          <h3 className="text-2xl font-bold">
            {current.relative_humidity_2m}%
          </h3>
        </div>

        <div className="rounded-xl bg-card p-5 shadow-sm">
          <Wind className="mb-3 text-accent" />
          <p className="text-sm text-muted">Wind Speed</p>
          <h3 className="text-2xl font-bold">
            {current.wind_speed_10m} km/h
          </h3>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold">7-Day Forecast</h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {weather.daily.time.map((date, index) => {
            const Icon = getWeatherIcon(weather.daily.weather_code[index]);

            return (
              <div
                key={date}
                className="rounded-xl bg-card p-4 text-center shadow-sm"
              >
                <p className="text-sm font-medium">
                  {new Date(date + "T12:00:00").toLocaleDateString(
                    "en-PH",
                    { weekday: "short" }
                  )}
                </p>

                <Icon size={32} className="mx-auto my-3 text-accent" />

                <p className="text-sm">
                  {getWeatherDescription(weather.daily.weather_code[index])}
                </p>

                <p className="mt-2 font-bold">
                  {Math.round(weather.daily.temperature_2m_max[index])}°
                  {" / "}
                  {Math.round(weather.daily.temperature_2m_min[index])}°
                </p>

                <p className="mt-1 text-xs text-muted">
                  Rain: {weather.daily.precipitation_probability_max[index]}%
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
