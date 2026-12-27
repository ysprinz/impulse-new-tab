# Impulse New Tab

Turn a new tab into a workspace for search, shortcuts, music and the day ahead. Choose from 22 widgets and switch between Personal, Study, Work and Gaming desktops.

**[Download 4.0.2 for Chromium](https://github.com/ysprinz/impulse-new-tab/releases/download/v4.0.2/impulse-new-tab.zip)** · [Installation](#installation) · [All features](#features) · [Screenshots](#screenshots) · [Keyboard shortcuts](#keyboard-shortcuts) · [Privacy](PRIVACY.md)

![Impulse 4.0.2 in Brave with a Tokyo forecast, shortcuts and the optional activity island](docs/dark.png)

**New in 4.0.2** — Pinned icons now use the same Liquid Glass as the home page buttons. Hover numbers are gone. Press **1–9** to open the first nine shortcuts, or turn off number keys under **Customize → Preferences**.

## Screenshots

Captured in a clean Brave profile with Tokyo as the example weather location. Click a preview for the full screenshot.

### Shortcut icons

[![Liquid Glass around the 15 pinned shortcut icons](docs/shortcuts.png)](docs/shortcuts.png)

Choose **Customize → Appearance → Liquid Glass buttons on home page** to toggle the effect. Classic mode and reduced motion use the standard icons. Settings stay glass-free.

### Light mode and customization

![Light mode with an alternate wallpaper](docs/preview.png)

| Appearance | Widgets | Layout |
| --- | --- | --- |
| [![Native appearance controls](docs/settings.png)](docs/settings.png) | [![Searchable widget library](docs/widgets.png)](docs/widgets.png) | [![Layout and presets](docs/layout.png)](docs/layout.png) |
| **Wallpapers** | **Desktops & tools** | **Playback preferences** |
| [![Wallpaper gallery](docs/wallpaper.png)](docs/wallpaper.png) | [![Desktops and optional tools](docs/desktops.png)](docs/desktops.png) | [![Optional music features](docs/preferences.png)](docs/preferences.png) |

## Installation

### Choose your desktop download

| Browser | Package | How to open it |
| --- | --- | --- |
| Chrome, Brave, Helium, Edge and other Chromium browsers | [Chromium ZIP](https://github.com/ysprinz/impulse-new-tab/releases/latest/download/impulse-new-tab.zip) | Follow steps 1–5 below. |
| Firefox | [Firefox ZIP](https://github.com/ysprinz/impulse-new-tab/releases/latest/download/impulse-firefox.zip) | Extract it. Open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → select **manifest.json**. Open a new tab. Repeat after restarting Firefox. |
| Safari and other WebKit browsers | [Standalone WebKit ZIP](https://github.com/ysprinz/impulse-new-tab/releases/latest/download/impulse-webkit.zip) | Extract everything. Open **impulse → index.html** and bookmark it. Set it as your homepage if your browser allows local pages. |
| Safari developers | [Safari extension source](https://github.com/ysprinz/impulse-new-tab/releases/latest/download/impulse-safari-source.zip) | See **BUILD.txt**. Requires macOS and Xcode. |

The [Firefox temporary add-on](https://extensionworkshop.com/documentation/develop/temporary-installation-in-firefox/) is unsigned and untested in Firefox. The standalone page was smoke-tested in WebKitGTK. It cannot automatically replace new tabs, and local file storage and weather access vary by browser. The [Safari source](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari) has not been built or signed.

### Chromium installation

Use this guide on a computer. You only need a ZIP file and your browser. No terminal, GitHub account or coding tools required.

### 1. Download Impulse

**[Download impulse-new-tab.zip](https://github.com/ysprinz/impulse-new-tab/releases/latest/download/impulse-new-tab.zip)**

Open **Downloads** on your computer. Look for `impulse-new-tab.zip`. Skip GitHub’s green **Code** button, which downloads the entire project.

### 2. Unzip it and keep the folder

| Computer | What to do |
| --- | --- |
| Windows | Right-click the ZIP → **Extract All** → **Extract**. |
| macOS | Double-click the ZIP in Finder. |
| Linux | Right-click the ZIP → **Extract Here**, or open it in Archive Manager and click **Extract**. |
| Chromebook | Open the ZIP in Files and copy the **impulse** folder into **My files** outside the ZIP. |

Move the extracted **impulse** folder somewhere permanent, such as **Documents**. Open it once in your file manager to check that it looks like this.

```text
Documents/
└── impulse/           ← Select this folder in step 4
    ├── manifest.json
    ├── index.html
    └── assets/
```

Other files are normal. If you see another **impulse** folder inside, go one level deeper. Your browser reads these files every time it loads the extension, so keep them in place.

### 3. Open the Extensions page

In the browser where you want Impulse, press **Ctrl + L** (**⌘ + L** on Mac). Paste the address below into the bar at the very top and press **Enter**.

| Desktop browser | Address to paste |
| --- | --- |
| Brave | `brave://extensions` |
| Helium, Google Chrome, Chromium, Ungoogled Chromium | `chrome://extensions` |
| Microsoft Edge | `edge://extensions` |
| Vivaldi | `vivaldi://extensions` |
| Opera and Opera GX | `opera://extensions` |
| Other Chromium browsers | Try `chrome://extensions` or open the browser menu → **Extensions** → **Manage extensions**. |

**Prefer clicking?** In Chrome or Edge, open the **⋮** or **…** menu in the top right, then **Extensions → Manage extensions**. In Edge you can also click the puzzle piece and choose **Manage extensions** as shown below.

![Edge Extensions menu with Manage extensions](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading-images/extensions-popup-no-extensions.png)

### 4. Turn on Developer mode and load the folder

1. Turn on **Developer mode** on the Extensions page. This is a browser switch. You don't need to change your computer's developer settings.
2. Click **Load unpacked**. It appears after you turn on the switch.
3. Go to **Documents → impulse**. Select the folder that contains `manifest.json` and click **Select Folder**, **Open** or **Select**.

> **The folder looks empty?** This window may show only folders and hide individual files. If you checked the files in step 2 and the path ends in **impulse**, click **Select Folder**. Don't select the ZIP, the assets folder or an individual file.

**Chrome and similar browsers** — Look at the top right for Developer mode and the top left for Load unpacked.

![Chrome Extensions page showing Developer mode and Load unpacked](https://developer.chrome.com/static/docs/extensions/get-started/tutorial/hello-world/image/extensions-page-e0d64d89a6acf.png)

**Microsoft Edge** — Look in the left sidebar for Developer mode.

![Edge Extensions page showing the Developer mode switch](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading-images/developermode-toggle.png)

### 5. Open your first Impulse tab

Find **Impulse New Tab** in the extensions list and check that it is switched on. Press **Ctrl + T** (**⌘ + T** on Mac). If the browser asks whether to keep the new tab change, choose **Keep it**. You should see the dashboard pictured above.

**Vivaldi users** — Open **Settings → Tabs → New Tab Page** and check **Controlled by Extension**.

### If something goes wrong

| What you see | What to try |
| --- | --- |
| “Manifest file is missing or unreadable” | Extract the ZIP first. Select the folder directly containing `manifest.json`. If you downloaded the GitHub source, open the project folder and select **impulse** inside it. |
| No **Load unpacked** button | Confirm Developer mode is on. Work or school policies may block local extensions. Ask your administrator if the switch is unavailable. |
| The old new tab still opens | Check that Impulse is enabled. Turn off any other new tab extension, then open a fresh tab. Opening the browser or clicking Home can show a different page. |
| It stopped working after moving the folder | Restore the folder to its original location and click **Reload** on the extension card. |

These instructions cover desktop Chromium browsers that allow both local Manifest V3 extensions and new tab overrides. Opening the Extensions page alone doesn't guarantee compatibility. Some browsers, including Opera variants, may keep their own start page. Mobile browsers and managed devices may lack these controls.

### Update or uninstall

**Update** — Close your Impulse tabs. Extract the [latest ZIP](https://github.com/ysprinz/impulse-new-tab/releases/latest/download/impulse-new-tab.zip), copy the contents of the new **impulse** folder into your existing **impulse** folder and replace matching files. Return to Extensions and click the circular **Reload** arrow on the Impulse card. Open a new tab.

![Chrome example showing the reload arrow on an extension card](https://developer.chrome.com/static/docs/extensions/get-started/tutorial/hello-world/image/reload-extension-241cc5378fffb.png)

**Uninstall** — On the Extensions page, switch Impulse off to try your previous new tab again. Choose **Remove** only if you want to uninstall it. Removing the extension can erase local settings.

Browser screenshots and further instructions from [Google Chrome for Developers](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked) and [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading). Their examples show sample extensions. Look for **Impulse New Tab** on your computer.

## Features

### Search and shortcuts

- **Web search** accepts a URL or a query. Choose a provider in Preferences, including Brave Search, DuckDuckGo and Google. YouTube has a separate search field.
- **Universal search** can include shortcuts, open tabs, bookmarks and history. Enable suggestions and the sources you want in **Desktops & tools**. Use the arrow keys and Enter to select a result.
- **Commands** opens with **Alt + K** or the Open commands button in Desktops & tools. Search actions, switch desktops, open the timer or find a site.
- **Minimal mode** shows only a clock and search. Press Esc to return.

[![Command palette](docs/commands.png)](docs/commands.png)

### Desktops, themes and activity

| Feature | How to use it |
| --- | --- |
| Desktops | Open **Customize → Desktops & tools**. Personal, Study, Work and Gaming remember layouts, stacks, shortcuts and appearance. Tasks, notes and calendar entries stay shared. |
| Activity island | Enable the island to see the time, track, timer and download activity. Click its center for a timer. Download access and timer notifications are separate switches. |
| Live wallpapers | Drop a WebM or MP4 up to 100 MB on the page or use **Wallpaper → Choose video**. Videos loop silently. Pause or remove the video to use still artwork. |
| Glass and motion | In Appearance, choose a home surface and turn glass buttons on or off. Desktops & tools adds refraction, reflection, spring animations, wallpaper parallax and tinted icons. |
| Automatic colors | Match the palette to your wallpaper, use system light or dark mode, or enable the sunrise and sunset schedule based on your weather city. |
| Export and import | Save a JSON setup file in **Desktops & tools**. Import replaces your current setup. Export a backup first. Keep files private because they include personal data. Device media and browser permissions stay local. |

### Widget library

Use **Customize → Widgets** to find, add or hide a widget. The dashboard includes these 22 choices.

| Group | Widgets and capabilities |
| --- | --- |
| Start | Greeting and search with digital and analog clocks, shortcut launcher, weather and forecast, YouTube search, Wikipedia answers |
| Planning | Monthly calendar with local events, Up next, tasks, world clock, countdown, Google Calendar |
| Listening | Now playing with cover colors, supported browser controls and a shortcut back to the source tab |
| Daily tools | Calculator, currency and unit conversion, dictionary and translation, Markdown sticky notes, daily habits and streaks |
| Activity | GitHub public contribution heatmap, RSS and Atom reader, screen time, download speed test, device and battery information |

**Calendar** — Embed a public Google Calendar ID or import individual events from an ICS file into the local calendar. Recurring series are skipped. This does not sync changes back to Google.

**Screen time** — Enable tracking to estimate focused website time at one-minute intervals. Clear the local counts from Desktops & tools. The speed test uses a 5 MB download. Battery status depends on browser support.

**Music** — In Preferences, enable volume and mute, the playing-tab switcher, expanded player, spinning vinyl and cover gradient separately. The expanded player includes fullscreen and an optional live spectrum. Select the playing tab and share its audio when prompted. The visualizer stops sharing when closed.

### Resize and stack

Drag a widget’s lower-right corner in edit mode to change width and minimum height. To stack widgets, assign two eligible widgets in the same column to Stack A, B or C. Swipe or use the arrows to switch. Greeting, YouTube and Now playing stay independent.



### Arrange your dashboard

1. Open **Customize → Widgets**. Choose **Now playing** or any other widget to add or hide it.
2. Click **Edit widget positions**. Unlock your layout first if you applied a locked preset.
3. Drag any widget across the dashboard. Grid lines appear during the drag. Other panels move down to make room.
4. Select **Done** at the bottom right to save. **Cancel** or **Esc** discards edits. **Reset grid** immediately restores the column layout.

Free placement works in windows at least 810 pixels wide. Narrower windows use columns without deleting saved positions. Now playing appears as a placeholder while editing even when nothing is playing.

### Personalize the new tab

- **Ask Wikipedia** — Type a topic or “What is gravity?” and press Enter. Read the introduction, expand it or switch to a related article without leaving the dashboard.

- **Now playing** — In the Chromium extension, play audio or video in a website, then open a new tab and select **Connect browser player**. Allow site access once. The glass background picks up the cover colors when gradients are enabled. Click the cover to return to the source. Spotify controls include previous, play/pause and next when the web player exposes them. Other media supports seeking and ten-second skips when available. Cover art depends on the site. Disconnect under **Customize → Preferences**. When the site does not expose a controllable player, use **Mute tab** or **Open tab**. These controls also work before you connect.

- **Glass surfaces** — Open **Customize → Appearance**. Choose Liquid to show more wallpaper, Frosted to soften busy images, Hybrid for pointer highlights, or Classic for the original look. Each works in light and dark mode.
- **Wallpapers** — Choose from 21 backgrounds or drop a JPG, PNG, WebP or AVIF file up to 40 MB onto the dashboard. Adjust blur, dimming and panel transparency independently.
- **Shortcuts** — Start with 15 pinned sites including ChatGPT. Pick from 37 app icons or add your own URLs. Drag icons with the filter cleared to reorder up to 48 shortcuts.
- **Widgets** — Combine search, shortcuts, weather, YouTube search, calendar, tasks, upcoming events, world clock, countdown and calculator. Drag a panel by its top grip or use the arrows in **Customize → Layout**.
- **Presets** — Start with Classic, Essentials or Planner. Save your own layout to capture widget positions and pinned sites. Applying a saved preset locks the layout. Unlock it in Customize to edit again.

## Keyboard shortcuts

Click the page first if the browser address bar has focus.

| Key | Action |
| --- | --- |
| `Alt + K` | Commands on Chromium. `Ctrl + K` also works if the browser passes it to the page. |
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

Run `python3 package.py` from the repository root to generate all four ZIPs. Reload the extension after changing files. See [Contributing](CONTRIBUTING.md) for testing guidance.

## Credits

Inspired by [Illogical Impulse](https://github.com/end-4/dots-hyprland). Home page buttons use [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs) by Bilal Abdullah Gürşen with CSS fallbacks for browsers without WebGL2. Widget panels use custom CSS.

[Component notices](impulse/glass/NOTICES.txt) · [App icon sources](impulse/assets/app-store/SOURCES.md) · [Tabler license](impulse/assets/tabler/LICENSE) · [Font licenses](impulse/assets/)

This independent project is unaffiliated with the services shown. Third-party artwork and trademarks belong to their respective owners.
