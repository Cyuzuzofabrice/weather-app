const form = document.querySelector("#weather-form");
const cityInput = document.querySelector("#city-input");

const statusCard = document.querySelector("#status-card");
const board = document.querySelector("#weather-board");

const locationLabel = document.querySelector("#location-label");
const currentTemp = document.querySelector("#current-temp");
const currentSummary = document.querySelector("#current-summary");
const currentIcon = document.querySelector("#current-icon");

const windSpeed = document.querySelector("#wind-speed");
const humidity = document.querySelector("#humidity");
const rainChance = document.querySelector("#rain-chance");

const forecastGrid = document.querySelector("#forecast-grid");

const body = document.body;

/* =========================
   WEATHER CODES (Open-Meteo)
========================= */
const weatherCodes = {
  0: ["Clear sky", "☀️"],
  1: ["Mainly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Fog", "🌫️"],
  48: ["Fog", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌧️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  71: ["Snow", "🌨️"],
  73: ["Snow", "🌨️"],
  75: ["Heavy snow", "🌨️"],
  80: ["Rain showers", "🌦️"],
  81: ["Rain showers", "🌦️"],
  82: ["Violent rain", "⛈️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm + hail", "⛈️"],
  99: ["Thunderstorm + hail", "⛈️"],
};

/* =========================
   AUTO GPS ON LOAD
========================= */
window.addEventListener("load", () => {
  getUserLocation();
});

/* =========================
   MANUAL SEARCH
========================= */
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const city = cityInput.value.trim();

  if (!city) {
    showStatus("Please enter a city name", true);
    return;
  }

  setLoading(true);
  showStatus(`Loading weather for ${city}...`);

  try {
    const place = await findCity(city);
    const forecast = await getForecast(place);

    renderWeather(place, forecast);

  } catch (err) {
    showStatus(err.message || "Weather loading failed", true);
    board.classList.add("hidden");
  } finally {
    setLoading(false);
  }
});

/* =========================
   GPS LOCATION
========================= */
async function getUserLocation() {
  if (!navigator.geolocation) {
    showStatus("GPS not supported. Search manually.");
    return;
  }

  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude, longitude } = pos.coords;

    try {
      showStatus("Detecting your location...");

      const place = await reverseGeo(latitude, longitude);
      const forecast = await getForecast(place);

      renderWeather(place, forecast);

    } catch (err) {
      showStatus("Unable to load GPS weather", true);
    }
  });
}

/* =========================
   CITY SEARCH
========================= */
async function findCity(city) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.search = new URLSearchParams({
    name: city,
    count: 1,
    language: "en",
    format: "json"
  });

  const res = await fetch(url);
  const data = await res.json();

  if (!data.results?.length) {
    throw new Error("City not found");
  }

  return data.results[0];
}

/* =========================
   GPS REVERSE GEO
========================= */
async function reverseGeo(lat, lon) {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/reverse");
  url.search = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    language: "en"
  });

  const res = await fetch(url);
  const data = await res.json();

  if (!data.results?.length) {
    return {
      name: "Your Location",
      latitude: lat,
      longitude: lon,
      country: ""
    };
  }

  return data.results[0];
}

/* =========================
   WEATHER API
========================= */
async function getForecast(place) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");

  url.search = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    timezone: "auto"
  });

  const res = await fetch(url);
  return res.json();
}

/* =========================
   RENDER UI
========================= */
function renderWeather(place, forecast) {
  const current = forecast.current;
  const [summary, icon] = weatherCodes[current.weather_code] || ["Weather", "🌡️"];

  locationLabel.textContent = `${place.name}${place.country ? ", " + place.country : ""}`;
  currentTemp.textContent = `${Math.round(current.temperature_2m)}°C`;
  currentSummary.textContent = summary;
  currentIcon.textContent = icon;

  windSpeed.textContent = `${Math.round(current.wind_speed_10m)} km/h`;
  humidity.textContent = `${current.relative_humidity_2m}%`;
  rainChance.textContent = `${forecast.daily.precipitation_probability_max[0]}%`;

  forecastGrid.innerHTML = forecast.daily.time
    .map((date, i) => {
      const [s, ic] = weatherCodes[forecast.daily.weather_code[i]] || ["", "🌡️"];

      return `
        <article class="forecast-day">
          <span>${formatDay(date)}</span>
          <div class="icon">${ic}</div>
          <strong>${Math.round(forecast.daily.temperature_2m_max[i])}° / ${Math.round(forecast.daily.temperature_2m_min[i])}°</strong>
          <p>${s}</p>
          <p>${forecast.daily.precipitation_probability_max[i]}% rain</p>
        </article>
      `;
    })
    .join("");

  statusCard.classList.add("hidden");
  board.classList.remove("hidden");

  animateUIChange();
  applyTheme(current.weather_code);
}

/* =========================
   APPLE STYLE ANIMATION
========================= */
function animateUIChange() {
  board.style.opacity = 0;
  board.style.transform = "translateY(10px)";

  setTimeout(() => {
    board.style.transition = "all 0.6s ease";
    board.style.opacity = 1;
    board.style.transform = "translateY(0)";
  }, 50);
}

/* =========================
   DYNAMIC THEMES (APPLE STYLE)
========================= */
function applyTheme(code) {
  body.classList.remove("sunny", "rainy", "cloudy", "night");

  const hour = new Date().getHours();
  const isNight = hour >= 19 || hour <= 5;

  if (isNight) {
    body.classList.add("night");
    return;
  }

  if ([61,63,65,80,81,82,95,96,99].includes(code)) {
    body.classList.add("rainy");
    return;
  }

  if ([1,2,3,45,48].includes(code)) {
    body.classList.add("cloudy");
    return;
  }

  body.classList.add("sunny");
}

/* =========================
   HELPERS
========================= */
function formatDay(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric"
  }).format(new Date(date));
}

function showStatus(msg, error = false) {
  statusCard.textContent = msg;
  statusCard.classList.remove("hidden");
  statusCard.classList.toggle("error", error);
}

function setLoading(isLoading) {
  const btn = form.querySelector("button");
  btn.disabled = isLoading;
  btn.textContent = isLoading ? "Loading..." : "Search";
}