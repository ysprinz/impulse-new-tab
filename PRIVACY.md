# Privacy and permissions

Impulse uses local extension storage for your settings, pinned addresses, greeting, chosen location, calendar entries, tasks and presets. The optional device wallpaper is converted to WebP and stored in IndexedDB in the browser. Replacing or removing it leaves your original file untouched. Hidden widgets keep their data. Saved presets keep copies of shortcuts. Removing the extension clears its local data.

The extension has no analytics or developer backend. Choosing a city sends the location search and browser language to geocoding-api.open-meteo.com. Weather requests send the selected coordinates and units to api.open-meteo.com when the widget loads and periodically while open. Hide Weather to stop forecast requests. These are the two host permissions in the manifest. See [Open-Meteo terms](https://open-meteo.com/en/terms).

Submitted searches go to the selected provider or YouTube. Clicking a shortcut opens its destination. Those services receive standard browsing requests and apply their own privacy policies.

The dashboard caches the last background color, wallpaper palette and forecast (including the requested coordinates and units) in localStorage. Forecasts are reused for ten minutes. Expired entries can remain until replaced or local data is cleared. The standalone version uses browser storage for settings.
