# WeatherNow: City Weather Dashboard

A weather dashboard built with plain HTML, CSS and JavaScript.

- Search any city: the [Open-Meteo](https://open-meteo.com/) geocoding API turns the name into coordinates, then the forecast API returns current weather and a 7-day forecast (no API key needed)
- `getCoordinates()` and `getWeather()` use `fetch` with `async`/`await` and check `response.ok`
- The API response is mapped into the same data shape used in Week 2, so the render functions did not change
- `getWeatherEmoji()` and `getWeatherText()` use Open-Meteo weather codes
- Loading message while fetching (Search button disabled), "City not found" for unknown cities, and a friendly error for network failures
- °C/°F toggle works with live data
- Stretch goal: "Use my location" button using `navigator.geolocation`

## Run it

Open `index.html` in a browser. No build step needed.