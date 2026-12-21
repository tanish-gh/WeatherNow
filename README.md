# WeatherNow: City Weather Dashboard

Search any city and see its current weather and a 7-day forecast. Save your favourite cities and open them with one click. Built with plain HTML, CSS and JavaScript.

- Live weather from the free [Open-Meteo](https://open-meteo.com/) API (no API key): city search via geocoding, then current conditions and a 7-day forecast
- Save favourite cities as chips; click one to load it, press × to remove it, duplicates are blocked
- Saved cities, the last viewed city and the chosen unit are remembered with `localStorage`
- °C/°F toggle (temperatures are stored in Celsius and converted only when displayed)
- "Use my location" button using the browser Geolocation API
- Hourly temperature bar chart for today (CSS only)
- Loading, "City not found" and network error messages
- Responsive layout that works at 375px with no sideways scrolling; keyboard friendly, with a skip link, visible focus styles and labelled controls
- Background theme changes with the weather (sunny, cloudy, rainy)

## Run it

Open `index.html` in a browser. No build step needed.