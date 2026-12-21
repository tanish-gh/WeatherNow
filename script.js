const sampleWeather = {
  current: {
    city: "Ranchi, India",
    date: "2026-12-18",
    temp: 24,
    code: 2,
    wind: 12,      
    humidity: 58  
  },
  daily: [
    { date: "2026-12-18", code: 2,  max: 25, min: 12 },
    { date: "2026-12-19", code: 0,  max: 27, min: 13 },
    { date: "2026-12-20", code: 0,  max: 28, min: 14 },
    { date: "2026-12-21", code: 3,  max: 24, min: 14 },
    { date: "2026-12-22", code: 61, max: 21, min: 13 },
    { date: "2026-12-23", code: 63, max: 20, min: 12 },
    { date: "2026-12-24", code: 2,  max: 23, min: 11 }
  ],
  hourly: [] 
};

const DEFAULT_CITY = "Ranchi";
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const STORAGE_KEYS = {
  saved: "weathernow:saved",
  last: "weathernow:last",
  unit: "weathernow:unit"
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (error) {
    console.warn(`Could not read "${key}" from storage`, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not save "${key}" to storage`, error);
  }
}

function isValidPlace(place) {
  return Boolean(place) &&
    typeof place.name === "string" && place.name.trim() !== "" &&
    Number.isFinite(place.latitude) && Number.isFinite(place.longitude);
}

function loadSavedCities() {
  const stored = readStorage(STORAGE_KEYS.saved, []);
  if (!Array.isArray(stored)) return [];
  return stored
    .filter(isValidPlace)
    .map(({ name, latitude, longitude }) => ({ name, latitude, longitude }));
}

let unit = readStorage(STORAGE_KEYS.unit, "C") === "F" ? "F" : "C"; 
let weather = sampleWeather;
let currentPlace = null;         
let savedCities = loadSavedCities();
let isLoading = false;

const searchForm = document.querySelector(".search-form");
const cityInput = document.querySelector("#city-input");
const searchButton = document.querySelector(".search-button");
const searchMessage = document.querySelector(".search-message");
const unitToggle = document.querySelector(".unit-toggle");
const locationButton = document.querySelector(".location-button");

const savedHeading = document.querySelector(".saved-heading");
const savedEmpty = document.querySelector(".saved-empty");
const savedList = document.querySelector(".saved-list");
const saveButton = document.querySelector(".save-button");

const currentSection = document.querySelector(".current-weather");
const currentCity = document.querySelector(".current-city");
const currentDate = document.querySelector(".current-date");
const currentTemp = document.querySelector(".current-temp");
const currentCondition = document.querySelector(".current-condition");
const currentIcon = document.querySelector(".current-icon");
const currentWind = document.querySelector(".current-wind");
const currentHumidity = document.querySelector(".current-humidity");
const forecastRow = document.querySelector(".forecast-row");
const hourlySection = document.querySelector(".hourly");
const hourlyChart = document.querySelector(".hourly-chart");

function getWeatherText(code) {
  if (code === 0) return "Clear sky";
  if (code === 1) return "Mainly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code >= 95 && code <= 99) return "Thunderstorm";
  return "Unknown";
}

function getWeatherEmoji(code) {
  if (code === 0 || code === 1) return "☀️";
  if (code === 2) return "⛅";
  if (code === 3) return "☁️";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 51 && code <= 57) return "🌦️";
  if (code >= 61 && code <= 67) return "🌧️";
  if (code >= 71 && code <= 77) return "❄️";
  if (code >= 80 && code <= 82) return "🌧️";
  if (code === 85 || code === 86) return "🌨️";
  if (code >= 95 && code <= 99) return "⛈️";
  return "🌡️";
}

function getTheme(code) {
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 99)) return "rainy";
  if (code === 2 || code === 3 || code === 45 || code === 48 || (code >= 71 && code <= 77) || code === 85 || code === 86) return "cloudy";
  return "sunny";
}

function toFahrenheit(c) {
  return c * 9 / 5 + 32;
}

function formatTemp(c, withUnit = true) {
  const value = unit === "F" ? toFahrenheit(c) : c;
  return `${Math.round(value)}°${withUnit ? unit : ""}`;
}

function formatDate(dateString, options) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN", options);
}

async function getCoordinates(city) {
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(city)}&count=1`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Geocoding request failed (${response.status})`);
  }
  const data = await response.json();

  if (!data.results || data.results.length === 0) {
    return null;
  }

  const place = data.results[0];
  return {
    name: place.country ? `${place.name}, ${place.country}` : place.name,
    latitude: place.latitude,
    longitude: place.longitude
  };
}

async function getWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: "temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    hourly: "temperature_2m",
    forecast_days: 7,
    timezone: "auto"
  });
  const response = await fetch(`${FORECAST_URL}?${params}`);
  if (!response.ok) {
    throw new Error(`Forecast request failed (${response.status})`);
  }
  return response.json();
}

function toWeatherData(cityName, api) {
  return {
    current: {
      city: cityName,
      date: api.current.time.slice(0, 10), 
      temp: api.current.temperature_2m,
      code: api.current.weather_code,
      wind: Math.round(api.current.wind_speed_10m),
      humidity: api.current.relative_humidity_2m
    },
    daily: api.daily.time.map((date, i) => ({
      date,
      code: api.daily.weather_code[i],
      max: api.daily.temperature_2m_max[i],
      min: api.daily.temperature_2m_min[i]
    })),
    hourly: api.hourly
      ? api.hourly.time.slice(0, 24).map((time, i) => ({
          hour: Number(time.slice(11, 13)),
          temp: api.hourly.temperature_2m[i]
        }))
      : []
  };
}
function sameCity(a, b) {
  const closeCoordinates =
    Math.abs(a.latitude - b.latitude) < 0.01 && Math.abs(a.longitude - b.longitude) < 0.01;
  return closeCoordinates || a.name.toLowerCase() === b.name.toLowerCase();
}

function isSaved(place) {
  return savedCities.some((city) => sameCity(city, place));
}

function saveCurrentCity() {
  if (!currentPlace || !currentPlace.canSave) return;

  if (isSaved(currentPlace)) {
    showMessage(`${currentPlace.name} is already saved.`);
    return;
  }

  const { name, latitude, longitude } = currentPlace;
  savedCities.push({ name, latitude, longitude });
  writeStorage(STORAGE_KEYS.saved, savedCities);
  renderSaved();
  updateSaveButton();
  showMessage(`Saved ${name}.`);
}

function removeSavedCity(index) {
  const [removed] = savedCities.splice(index, 1);
  writeStorage(STORAGE_KEYS.saved, savedCities);
  renderSaved();
  updateSaveButton();
  showMessage(`Removed ${removed.name}.`);

  const loadButtons = savedList.querySelectorAll(".chip-load");
  const next = loadButtons[Math.min(index, loadButtons.length - 1)];
  (next || savedHeading).focus();
}

function renderCurrent(data) {
  const condition = getWeatherText(data.code);
  currentCity.textContent = data.city;
  currentDate.textContent = formatDate(data.date, { weekday: "long", day: "numeric", month: "long" });
  currentTemp.textContent = formatTemp(data.temp);
  currentCondition.textContent = condition;
  currentIcon.textContent = getWeatherEmoji(data.code);
  currentIcon.setAttribute("aria-label", condition);
  currentWind.textContent = `${data.wind} km/h`;
  currentHumidity.textContent = `${data.humidity}%`;

  document.body.dataset.weather = getTheme(data.code);
}

function renderForecast(days) {
  forecastRow.innerHTML = days
    .map((day) => `
      <article class="forecast-card">
        <h3 class="forecast-day">${formatDate(day.date, { weekday: "short" })}</h3>
        <span class="forecast-icon" role="img" aria-label="${getWeatherText(day.code)}">${getWeatherEmoji(day.code)}</span>
        <p class="forecast-max">${formatTemp(day.max, false)}</p>
        <p class="forecast-min">${formatTemp(day.min, false)}</p>
      </article>
    `)
    .join("");
}

function renderHourly(hours) {
  if (!hours || hours.length === 0) {
    hourlySection.hidden = true;
    return;
  }
  hourlySection.hidden = false;

  const temps = hours.map((h) => h.temp);
  const low = Math.min(...temps);
  const high = Math.max(...temps);
  const range = high - low || 1;

  hourlyChart.setAttribute(
    "aria-label",
    `Hourly temperature today: low ${formatTemp(low)}, high ${formatTemp(high)}`
  );

  hourlyChart.innerHTML = hours
    .map((h) => {
      const height = 15 + ((h.temp - low) / range) * 85; 
      const showLabel = h.hour % 3 === 0;
      const time = `${String(h.hour).padStart(2, "0")}:00`;
      return `
        <li class="hour" title="${time}: ${formatTemp(h.temp)}">
          <span class="hour-value">${showLabel ? formatTemp(h.temp, false) : ""}</span>
          <span class="hour-track"><span class="hour-bar" style="height: ${height.toFixed(0)}%"></span></span>
          <span class="hour-label">${showLabel ? String(h.hour).padStart(2, "0") : ""}</span>
        </li>`;
    })
    .join("");
}

function renderSaved() {
  savedEmpty.hidden = savedCities.length > 0;
  savedList.hidden = savedCities.length === 0;
  savedList.replaceChildren();

  savedCities.forEach((city, index) => {
    const item = document.createElement("li");
    item.className = "chip";

    const loadButton = document.createElement("button");
    loadButton.type = "button";
    loadButton.className = "chip-load";
    loadButton.dataset.index = index;
    loadButton.textContent = city.name; 
    if (currentPlace && sameCity(city, currentPlace)) {
      loadButton.setAttribute("aria-current", "true");
    }

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "chip-remove";
    removeButton.dataset.index = index;
    removeButton.setAttribute("aria-label", `Remove ${city.name}`);
    removeButton.textContent = "×";

    item.append(loadButton, removeButton);
    savedList.append(item);
  });
}

function updateSaveButton() {
  const canSave = Boolean(currentPlace && currentPlace.canSave);
  saveButton.hidden = !canSave;
  if (!canSave) return;

  const saved = isSaved(currentPlace);
  saveButton.textContent = saved ? "★ Saved" : "☆ Save city";
  saveButton.setAttribute("aria-pressed", String(saved));
}

function renderAll() {
  renderCurrent(weather.current);
  renderForecast(weather.daily);
  renderHourly(weather.hourly);
  renderSaved();
  updateSaveButton();
  unitToggle.textContent = unit === "C" ? "Switch to °F" : "Switch to °C";
}

function showMessage(text, type = "info") {
  searchMessage.textContent = text;
  searchMessage.classList.toggle("is-error", type === "error");
}

function setLoading(loading) {
  isLoading = loading;
  searchButton.disabled = loading;
  locationButton.disabled = loading;
  currentSection.classList.toggle("is-loading", loading);
  forecastRow.classList.toggle("is-loading", loading);
  if (loading) showMessage("Loading...");
}

async function loadWeather(lookup, { notFound, errorText } = {}) {
  setLoading(true);
  try {
    const result = await lookup();
    if (result === null) {
      showMessage(notFound || "Nothing found.", "error");
      return false;
    }

    weather = result.data;
    currentPlace = result.place;
    if (currentPlace.canSave) {
      const { name, latitude, longitude } = currentPlace;
      writeStorage(STORAGE_KEYS.last, { name, latitude, longitude });
    }
    renderAll();
    showMessage("");
    return true;
  } catch (error) {
    console.error(error);
    showMessage(
      (errorText && errorText(error)) || "Couldn't load weather. Check your connection and try again.",
      "error"
    );
    return false;
  } finally {
    setLoading(false);
  }
}

async function lookupPlace(place) {
  const api = await getWeather(place.latitude, place.longitude);
  return {
    place: { name: place.name, latitude: place.latitude, longitude: place.longitude, canSave: true },
    data: toWeatherData(place.name, api)
  };
}

async function lookupCity(city) {
  const place = await getCoordinates(city);
  if (place === null) return null;
  return lookupPlace(place);
}

async function lookupHere() {
  const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
  });
  const { latitude, longitude } = position.coords;
  const api = await getWeather(latitude, longitude);
  return {
    place: { name: "Your location", latitude, longitude, canSave: false },
    data: toWeatherData("Your location", api)
  };
}

unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  writeStorage(STORAGE_KEYS.unit, unit);
  renderAll();
});

searchForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (city === "") {
    showMessage("Enter a city name to search.", "error");
    cityInput.focus();
    return;
  }

  const ok = await loadWeather(() => lookupCity(city), {
    notFound: `City not found: "${city}". Check the spelling and try again.`
  });
  if (ok) cityInput.value = "";
});

locationButton.addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    showMessage("Your browser doesn't support location.", "error");
    return;
  }
  loadWeather(lookupHere, {
    errorText: (error) =>
      error && error.code === 1
        ? "Location permission was denied."
        : "Couldn't get your location or its weather."
  });
});

saveButton.addEventListener("click", saveCurrentCity);

savedList.addEventListener("click", (event) => {
  const removeButton = event.target.closest(".chip-remove");
  if (removeButton) {
    removeSavedCity(Number(removeButton.dataset.index));
    return;
  }

  const loadButton = event.target.closest(".chip-load");
  if (loadButton && !isLoading) {
    const city = savedCities[Number(loadButton.dataset.index)];
    loadWeather(() => lookupPlace(city));
  }
});

renderAll();

const lastPlace = readStorage(STORAGE_KEYS.last, null);
if (isValidPlace(lastPlace)) {
  loadWeather(() => lookupPlace(lastPlace)); 
} else {
  loadWeather(() => lookupCity(DEFAULT_CITY), { notFound: "Couldn't find the default city." });
}