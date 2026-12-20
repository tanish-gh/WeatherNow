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
  ]
};

const DEFAULT_CITY = "Ranchi";
const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

let unit = "C"; 
let weather = sampleWeather;

const searchForm = document.querySelector(".search-form");
const cityInput = document.querySelector("#city-input");
const searchButton = document.querySelector(".search-button");
const searchMessage = document.querySelector(".search-message");
const unitToggle = document.querySelector(".unit-toggle");
const locationButton = document.querySelector(".location-button");

const currentSection = document.querySelector(".current-weather");
const currentCity = document.querySelector(".current-city");
const currentDate = document.querySelector(".current-date");
const currentTemp = document.querySelector(".current-temp");
const currentCondition = document.querySelector(".current-condition");
const currentIcon = document.querySelector(".current-icon");
const currentWind = document.querySelector(".current-wind");
const currentHumidity = document.querySelector(".current-humidity");
const forecastRow = document.querySelector(".forecast-row");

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
    }))
  };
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

function renderAll() {
  renderCurrent(weather.current);
  renderForecast(weather.daily);
  unitToggle.textContent = unit === "C" ? "Switch to °F" : "Switch to °C";
}

function showMessage(text, type = "info") {
  searchMessage.textContent = text;
  searchMessage.classList.toggle("is-error", type === "error");
}

function setLoading(isLoading) {
  searchButton.disabled = isLoading;
  locationButton.disabled = isLoading;
  currentSection.classList.toggle("is-loading", isLoading);
  forecastRow.classList.toggle("is-loading", isLoading);
  if (isLoading) showMessage("Loading...");
}

async function loadWeather(lookup, notFoundMessage) {
  setLoading(true);
  try {
    const data = await lookup();
    if (data === null) {
      showMessage(notFoundMessage, "error");
      return;
    }
    weather = data;
    renderAll();
    showMessage("");
  } catch (error) {
    console.error(error);
    showMessage("Couldn't load weather. Check your connection and try again.", "error");
  } finally {
    setLoading(false);
  }
}

async function lookupCity(city) {
  const place = await getCoordinates(city);
  if (place === null) return null;
  const api = await getWeather(place.latitude, place.longitude);
  return toWeatherData(place.name, api);
}

async function lookupHere() {
  const position = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
  });
  const { latitude, longitude } = position.coords;
  const api = await getWeather(latitude, longitude);
  return toWeatherData("Your location", api);
}

unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  renderAll();
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (city === "") {
    showMessage("Enter a city name to search.", "error");
    cityInput.focus();
    return;
  }

  loadWeather(() => lookupCity(city), `City not found: "${city}". Check the spelling and try again.`)
    .then(() => { cityInput.value = ""; });
});

locationButton.addEventListener("click", () => {
  if (!("geolocation" in navigator)) {
    showMessage("Your browser doesn't support location.", "error");
    return;
  }
  setLoading(true);
  lookupHere()
    .then((data) => {
      weather = data;
      renderAll();
      showMessage("");
    })
    .catch((error) => {
      console.error(error);
      const denied = error && error.code === 1;
      showMessage(
        denied ? "Location permission was denied." : "Couldn't get your location or its weather.",
        "error"
      );
    })
    .finally(() => setLoading(false));
});

renderAll();
loadWeather(() => lookupCity(DEFAULT_CITY), "Couldn't find the default city.");