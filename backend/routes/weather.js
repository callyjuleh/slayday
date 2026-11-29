const express = require("express");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

const DEFAULT_CITY = process.env.WEATHER_DEFAULT_CITY || "Manila";

const CONDITIONS = {
  0: "Clear sky",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  48: "Foggy",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  56: "Freezing drizzle",
  57: "Freezing drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  66: "Freezing rain",
  67: "Freezing rain",
  80: "Rain showers",
  81: "Rain showers",
  82: "Heavy rain showers",
  95: "Thunderstorm",
  96: "Thunderstorm with hail",
  99: "Thunderstorm with hail",
};

const RAINY_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);

function describe(code) {
  return CONDITIONS[code] || "Cloudy";
}

async function getJson(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Weather request failed (${response.status})`);
  return response.json();
}

// GET /api/weather?city=Manila
router.get("/", async (req, res) => {
  try {
    const city = String(req.query.city || DEFAULT_CITY).trim();

    // 1. Hanapin ang coordinates ng city
    const geo = await getJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
    );
    if (!geo.results || geo.results.length === 0) {
      return res.status(404).json({ message: `Cannot find "${city}". Try another city.` });
    }
    const place = geo.results[0];

    // 2. Kunin ang current weather at 5-day forecast
    const data = await getJson(
      "https://api.open-meteo.com/v1/forecast" +
        `?latitude=${place.latitude}&longitude=${place.longitude}` +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
        "&timezone=auto&forecast_days=5"
    );

    res.json({
      location: { name: place.name, country: place.country || "" },
      current: {
        temp: Math.round(data.current.temperature_2m),
        feelsLike: Math.round(data.current.apparent_temperature),
        humidity: data.current.relative_humidity_2m,
        wind: Math.round(data.current.wind_speed_10m),
        code: data.current.weather_code,
        condition: describe(data.current.weather_code),
      },
      daily: data.daily.time.map((date, i) => ({
        date,
        code: data.daily.weather_code[i],
        condition: describe(data.daily.weather_code[i]),
        max: Math.round(data.daily.temperature_2m_max[i]),
        min: Math.round(data.daily.temperature_2m_min[i]),
        rainChance: data.daily.precipitation_probability_max[i] ?? 0,
        rainy: RAINY_CODES.has(data.daily.weather_code[i]),
      })),
    });
  } catch (error) {
    console.error("Weather error:", error);
    res.status(502).json({ message: "Weather service is unavailable. Please try again." });
  }
});

module.exports = router;