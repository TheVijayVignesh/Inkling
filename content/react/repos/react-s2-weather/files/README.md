# weather

A small weather page: pick a city, switch between Celsius and Fahrenheit, see the current conditions and a short outlook. The data comes from a fake API with a short delay and a request limit.

- `src/main.jsx` mounts the app.
- `src/App.jsx` holds the chosen city and unit.
- `src/CurrentWeather.jsx` and `src/Outlook.jsx` show the two panels.
- `src/hooks.js` loads the data for each panel.
- `src/weatherApi.js` is the fake API.
- `src/units.js` converts and describes temperatures.
