# WeatherNow: City Weather Dashboard

A weather dashboard built with plain HTML, CSS and JavaScript.

- Dashboard is rendered by JavaScript from a `sampleWeather` object (`current` + 7-day `daily` array)
- `renderCurrent()` and `renderForecast()` build the cards; no forecast HTML is hard-coded
- `getWeatherEmoji()` maps a condition to an emoji
- °C/°F toggle: temperatures are stored in Celsius and converted only when rendering
- Search form rejects empty input with a message and shows the typed city name for now
- Background colour changes with the current condition (sunny, cloudy, rainy)

The static layout, filled with sample data:
- Search bar with a labelled input and a Search button
- Large current-weather card (city, date, temperature, conditions, wind, humidity)
- Row of 7 forecast cards that share one `.forecast-card` class
- Flexbox layout, CSS variables for colours and spacing, no inline styles
- Forecast row scrolls horizontally on small screens

Open `index.html` in a browser. No build step needed.
