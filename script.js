const sampleWeather = {
  current: {
    city: "Ranchi, India",
    date: "2026-12-18",
    temp: 24,
    condition: "partly cloudy",
    wind: 12,    
    humidity: 58   
  },
  daily: [
    { date: "2026-12-18", condition: "partly cloudy", max: 25, min: 12 },
    { date: "2026-12-19", condition: "sunny",         max: 27, min: 13 },
    { date: "2026-12-20", condition: "sunny",         max: 28, min: 14 },
    { date: "2026-12-21", condition: "cloudy",        max: 24, min: 14 },
    { date: "2026-12-22", condition: "rain",          max: 21, min: 13 },
    { date: "2026-12-23", condition: "rain",          max: 20, min: 12 },
    { date: "2026-12-24", condition: "partly cloudy", max: 23, min: 11 }
  ]
};

let unit = "C"; 

const searchForm = document.querySelector(".search-form");
const cityInput = document.querySelector("#city-input");
const searchMessage = document.querySelector(".search-message");
const unitToggle = document.querySelector(".unit-toggle");

const currentCity = document.querySelector(".current-city");
const currentDate = document.querySelector(".current-date");
const currentTemp = document.querySelector(".current-temp");
const currentCondition = document.querySelector(".current-condition");
const currentIcon = document.querySelector(".current-icon");
const currentWind = document.querySelector(".current-wind");
const currentHumidity = document.querySelector(".current-humidity");
const forecastRow = document.querySelector(".forecast-row");

function toFahrenheit(c) {
  return c * 9 / 5 + 32;
}

function formatTemp(c, withUnit = true) {
  const value = unit === "F" ? toFahrenheit(c) : c;
  return `${Math.round(value)}°${withUnit ? unit : ""}`;
}

function getWeatherEmoji(condition) {
  const text = condition.toLowerCase();
  if (text.includes("thunder") || text.includes("storm")) return "⛈️";
  if (text.includes("rain") || text.includes("drizzle")) return "🌧️";
  if (text.includes("snow")) return "❄️";
  if (text.includes("fog") || text.includes("mist")) return "🌫️";
  if (text.includes("partly")) return "⛅";
  if (text.includes("cloud")) return "☁️";
  if (text.includes("sun") || text.includes("clear")) return "☀️";
  return "🌡️";
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatDate(dateString, options) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN", options);
}

function renderCurrent(data) {
  currentCity.textContent = data.city;
  currentDate.textContent = formatDate(data.date, { weekday: "long", day: "numeric", month: "long" });
  currentTemp.textContent = formatTemp(data.temp);
  currentCondition.textContent = capitalize(data.condition);
  currentIcon.textContent = getWeatherEmoji(data.condition);
  currentIcon.setAttribute("aria-label", capitalize(data.condition));
  currentWind.textContent = `${data.wind} km/h`;
  currentHumidity.textContent = `${data.humidity}%`;

  document.body.dataset.weather = getTheme(data.condition);
}

function renderForecast(days) {
  forecastRow.innerHTML = days
    .map((day) => `
      <article class="forecast-card">
        <h3 class="forecast-day">${formatDate(day.date, { weekday: "short" })}</h3>
        <span class="forecast-icon" role="img" aria-label="${capitalize(day.condition)}">${getWeatherEmoji(day.condition)}</span>
        <p class="forecast-max">${formatTemp(day.max, false)}</p>
        <p class="forecast-min">${formatTemp(day.min, false)}</p>
      </article>
    `)
    .join("");
}

function renderAll() {
  renderCurrent(sampleWeather.current);
  renderForecast(sampleWeather.daily);
  unitToggle.textContent = unit === "C" ? "Switch to °F" : "Switch to °C";
}

function getTheme(condition) {
  const text = condition.toLowerCase();
  if (text.includes("rain") || text.includes("storm") || text.includes("drizzle")) return "rainy";
  if (text.includes("cloud") || text.includes("fog") || text.includes("mist")) return "cloudy";
  return "sunny";
}

unitToggle.addEventListener("click", () => {
  unit = unit === "C" ? "F" : "C";
  renderAll();
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const city = cityInput.value.trim();
  if (city === "") {
    searchMessage.textContent = "Enter a city name to search.";
    cityInput.focus();
    return;
  }

  searchMessage.textContent = "";
  sampleWeather.current.city = city; 
  renderAll();
  cityInput.value = "";
});

renderAll();