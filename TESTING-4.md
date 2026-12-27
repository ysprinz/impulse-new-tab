# Impulse 4.0 · Local test guide

Reload Impulse at `chrome://extensions` in Helium, then open a fresh tab. Keep your current extension folder in place to preserve its ID and preferences. This test build targets desktop Chromium.

| Where | What to try |
| --- | --- |
| Customize → Preferences → Now playing | Toggle cover color, volume, tab switcher, expanded player, or vinyl separately. Basic mode still uses tab controls where a site does not expose media. |
| Expanded player | Use Fullscreen or Visualize tab audio. Select the playing browser tab with audio sharing on. The extension immediately stops the video track, analyzes sound locally and stops capture on close. |
| Customize → Desktops & tools | Switch between Personal, Work, Study and Gaming. Try Minimal mode and Esc. Enable the island, search suggestions, automatic day/night using the weather city, parallax, tinted icons, spring motion and glass settings here. |
| Island | Click the center to see activity, set a timer and check downloads. Notifications and download access are separate opt-ins. |
| Commands | Alt + K or Customize → Desktops & tools → Open commands. Ctrl + K works when the browser passes it through. An alternative can be set at chrome://extensions/shortcuts. |
| Universal search | Turn on suggestions and the browser sources you want. Arrow down selects results. Enter in the main input still opens the chosen search engine. |
| Customize → Widgets | Search the library and add widgets. Assign two widgets in one column to the same stack and use arrows or swipe. Greeting, YouTube and Now playing stay independent. |
| Edit widget positions | On a desktop window at least 810 px wide, drag the lower-right corner. Width and minimum height are saved with Done. Content can expand a widget. |
| Customize → Wallpaper | Pick a WebM or MP4 up to 100 MB. Pause or remove it to restore the still image. Videos play silently. |
| Google Calendar | Embed a public calendar using its ID, or import individual events from a local ICS file. This is not account sync. Recurring series are skipped. |
| Screen time | Enable tracking under Desktops & tools. Active time is estimated once per minute. Idle, background windows and private browsing are excluded. |
| Export setup | Keep the JSON private. It includes notes, pinned URLs, tasks, saved desktops, weather city and events. It excludes media files, permission grants, tracking history and external feed connections. Import replaces settings, so export your current setup first. |

Network tools only work when their providers are reachable. The speed widget downloads a 5 MB test file, and does not measure uploads.
