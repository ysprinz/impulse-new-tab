# Impulse New Tab

A customizable new tab page for Helium and Brave. Arrange your shortcuts and widgets, drop in a wallpaper, and let the dashboard pick up its colors.

**[Download v3.4.0](https://github.com/ysprinz/impulse-new-tab/releases/download/v3.4.0/impulse-new-tab.zip)** · [Installation](#installation) · [Screenshots](#screenshots) · [Privacy](PRIVACY.md) · [Changelog](CHANGELOG.md)

![Impulse 3.4 in Helium with Hybrid glass, a Tokyo forecast, shortcuts and a calendar](docs/dark.png)

## Installation

1. Download and extract the [extension ZIP](https://github.com/ysprinz/impulse-new-tab/releases/latest/download/impulse-new-tab.zip) into a permanent folder.
2. In Helium, open `chrome://extensions`. In Brave, open `brave://extensions`.
3. Enable **Developer mode** and click **Load unpacked**.
4. Select the **impulse** folder containing `manifest.json`. Open a new tab.

To update, replace the files inside the same folder and click **Reload** on the extensions page. Keep the folder in place while the extension is installed. If another extension controls your new tab, disable it first.

## Make it yours

- **Glass surfaces** — Open **Customize → Appearance**. Choose Liquid to show more wallpaper, Frosted to soften busy images, Hybrid for pointer highlights, or Classic for the original look. Each works in light and dark mode.
- **Wallpapers** — Choose from 21 backgrounds or drop a JPG, PNG, WebP or AVIF file up to 40 MB onto the dashboard. Adjust blur, dimming and panel transparency independently.
- **Shortcuts** — Start with 15 pinned sites including ChatGPT. Pick from 37 app icons or add your own URLs. Drag icons with the filter cleared to reorder up to 48 shortcuts.
- **Widgets** — Combine search, shortcuts, weather, YouTube search, calendar, tasks, upcoming events, world clock, countdown and calculator. Drag a panel by its top grip or use the arrows in **Customize → Layout**.
- **Presets** — Start with Classic, Essentials or Planner. Save your own layout to capture widget positions and pinned sites. Applying a saved preset locks the layout. Unlock it in Customize to edit again.

## Screenshots

Captured in Helium using a clean profile and Tokyo as the example weather location.

![Light mode with Hybrid glass](docs/preview.png)

| Glass controls | Layout editor | Wallpaper picker |
| --- | --- | --- |
| [![Appearance settings](docs/settings.png)](docs/settings.png) | [![Layout presets](docs/layout.png)](docs/layout.png) | [![Wallpapers](docs/wallpaper.png)](docs/wallpaper.png) |

## Keyboard shortcuts

Click the page first if the browser address bar has focus.

| Key | Action |
| --- | --- |
| `/` | Focus web search |
| `.` | Filter shortcuts |
| `1`–`9` | Open a pinned site |
| `,` | Customize |
| `?` | Keyboard help |
| `Esc` | Close the current dialog |

## Privacy

Settings, tasks, events and your device wallpaper stay in the browser profile. Weather is optional and uses [Open-Meteo](https://open-meteo.com/). Searches go to the selected provider or YouTube. See [Privacy and permissions](PRIVACY.md).

## Development

Clone the repository and load `impulse/` directly. The Manifest V3 extension includes its compiled assets. No build is needed for installation.

For a local preview, run `python3 -m http.server 8765 --bind 127.0.0.1 --directory impulse` from the repository root and visit [localhost](http://127.0.0.1:8765/). The preview has separate local settings.

To rebuild the glass controls with Node.js 22 and Bash, run the following from the repository root.

```sh
cd glass-source
npm ci
bash build.sh
```

Reload the extension after changing files. See [Contributing](CONTRIBUTING.md) for testing guidance.

## Credits

Inspired by [Illogical Impulse](https://github.com/end-4/dots-hyprland). The buttons, tabs, sliders and switches use [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) by Bilal Abdullah Gürşen with CSS fallbacks for browsers without WebGL2. Widget panels use custom CSS.

[Component notices](impulse/glass/NOTICES.txt) · [App icon sources](impulse/assets/app-store/SOURCES.md) · [Tabler license](impulse/assets/tabler/LICENSE) · [Font licenses](impulse/assets/)

This independent project is unaffiliated with the services shown. Third-party artwork and trademarks belong to their respective owners.
