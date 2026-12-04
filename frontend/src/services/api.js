import axios from "axios";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api`,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("slayday_token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      localStorage.getItem("slayday_token")
    ) {
      localStorage.removeItem("slayday_token");
      localStorage.removeItem("slayday_user");
      window.location.href = "/login";
    }

    return Promise.reject(error);
  }
);

// ==============================
// AUTH
// ==============================

export const registerUser = (data) =>
  api.post("/auth/register", data);

export const loginUser = (data) =>
  api.post("/auth/login", data);


// ==============================
// ITEMS / WARDROBE
// ==============================

export const getItems = (params = {}) =>
  api.get("/items", { params });

export const createItem = (data) =>
  api.post("/items", data);

export const updateItem = (id, data) =>
  api.put(`/items/${id}`, data);

export const deleteItem = (id) =>
  api.delete(`/items/${id}`);


// ==============================
// DASHBOARD
// ==============================

export const getDashboard = () =>
  api.get("/dashboard");


// OUTFITS
export const getOutfits = () => api.get("/outfits");

export const createOutfit = (data) => api.post("/outfits", data);

export const updateOutfit = (id, data) =>
  api.put(`/outfits/${id}`, data);

export const deleteOutfit = (id) => api.delete(`/outfits/${id}`);

// ==============================
// SCHEDULE / PLANNER
// ==============================

export const getSchedules = (status = "planned") =>
  api.get("/schedule", { params: { status } });

export const createSchedule = (data) =>
  api.post("/schedule", data);

export const updateSchedule = (id, data) =>
  api.put(`/schedule/${id}`, data);

export const markScheduleWorn = (id) =>
  api.patch(`/schedule/${id}/worn`);

export const deleteSchedule = (id) =>
  api.delete(`/schedule/${id}`);


// ==============================
// WEATHER
// Open-Meteo API - No API key required
// Default coordinates: Parañaque City
// ==============================

export const getWeather = async () => {
  const response = await axios.get(
    "https://api.open-meteo.com/v1/forecast",
    {
      params: {
        latitude: 14.4793,
        longitude: 121.0198,
        daily: [
          "weather_code",
          "temperature_2m_max",
          "temperature_2m_min",
          "precipitation_probability_max",
        ],
        timezone: "Asia/Manila",
        forecast_days: 5,
      },
    }
  );

  const weatherNames = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Thunderstorm with heavy hail",
  };

  const daily = response.data.daily.time.map((date, index) => {
    const code = response.data.daily.weather_code[index];
    const rainChance =
      response.data.daily.precipitation_probability_max[index] ?? 0;

    return {
      date,
      code,
      condition: weatherNames[code] || "Unknown weather",
      max: response.data.daily.temperature_2m_max[index],
      min: response.data.daily.temperature_2m_min[index],
      rainChance,
      rainy:
        [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99]
          .includes(code) || rainChance >= 50,
    };
  });

  return {
    data: {
      daily,
    },
  };
};

// Para sa mga litrato ng damit
const API_ORIGIN = import.meta.env.VITE_API_URL || "http://localhost:5000";
export const imageUrl = (path) => (path ? `${API_ORIGIN}${path}` : null);

// ==============================
// DEFAULT EXPORT
// ==============================

export default api;