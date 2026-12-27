# Privacy and permissions

Impulse uses local extension storage for your settings, pinned addresses, greeting, chosen location, calendar entries, tasks and presets. The optional device wallpaper is converted to WebP and stored in IndexedDB in the browser. Replacing or removing it leaves your original file untouched. Hidden widgets keep their data. Saved presets keep copies of shortcuts. Removing the extension clears its local data.

The extension has no analytics or developer backend. Choosing a city sends the location search and browser language to geocoding-api.open-meteo.com. Weather requests send the selected coordinates and units to api.open-meteo.com when the widget loads and periodically while open. Hide Weather to stop forecast requests. These are the two host permissions in the manifest. See [Open-Meteo terms](https://open-meteo.com/en/terms).

Submitted searches go to the selected provider or YouTube. Clicking a shortcut opens its destination. Those services receive standard browsing requests and apply their own privacy policies.

The dashboard caches the last background color, wallpaper palette and forecast (including the requested coordinates and units) in localStorage. Forecasts are reused for ten minutes. Expired entries can remain until replaced or local data is cleared. The standalone version uses browser storage for settings.

### Optional browser player

Before connecting, Impulse checks whether any tab is audible to show basic mute and open-tab controls and the connection button. Connecting grants optional HTTP and HTTPS site access. While a new tab is visible, the player uses the scripting permission to inspect audio and video elements in audible tabs and the most recent player, including embedded frames. It reads track metadata, page title, playback state and timing, and controls playback on request. Track information stays in memory. Loading artwork can contact the HTTPS image host supplied by the media site. Disconnect in Customize → Preferences to revoke optional access.

Submitting Ask Wikipedia sends the search terms to English Wikipedia. Results appear on the dashboard. The widget does not store a search history.

## 4.0 local test features

Optional bookmark, tab and history lookups run locally. Downloads access shows active transfers. With screen time enabled, the background worker samples the focused, non-private website once a minute while active and stores the current day's minute counts by hostname locally. Disabling sampling stops future updates. Clear counts in Desktops & tools. Alarms support the timer and optional sampling. Optional notifications report timer completion.

GitHub activity sends the entered account to github.com. The RSS reader contacts the chosen HTTPS host. A public calendar embed contacts Google Calendar. An ICS import is parsed on device. Currency conversion sends the currency pair to Frankfurter. DictionaryAPI and MyMemory receive submitted text. Speed testing downloads from Cloudflare. Notes, habits, layouts and media stay in the local profile unless included in a setup export. Exports contain personal information. The expanded player only analyzes audio after the user selects a source. It does not store or upload a recording.
