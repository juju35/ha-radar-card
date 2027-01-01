# ha-radar-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-radar-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-radar-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-radar-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-radar-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-radar-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-radar-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-radar-card)](https://github.com/juju35/ha-radar-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-radar-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/images/icon.svg" alt="Radar Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-radar-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://esphome.io"><picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-radar-card/main/images/esphome-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/images/esphome.png" alt="ESPHome" height="48"></picture></a>
</p>

A room seen **from above** by a presence radar in Home Assistant: the **people in it as they move**, those who sit still included, the **detection zones drawn on the plan** with a finger or the mouse, and the day of each zone.

It works on top of the [LD2450](https://esphome.io/components/sensor/ld2450/) component of [ESPHome](https://www.home-assistant.io/integrations/esphome/), and the boards made with it.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-radar-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [Radar Card](#radar-card) | `custom:radar-card` | The plan, the people and the zones with their day |
| [Radar Mini Card](#radar-mini-card) | `custom:radar-mini-card` | How many people and where on one line, with a zoom to the full card |

| Radar Card | Radar Mini Card |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card.png" alt="Radar card" width="400"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card-dark.png"><img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card.png" alt="Radar mini card" width="380"></picture> |

## Features

- Visual editor for both cards; options left at their default are kept out of the YAML
- Light and dark themes, `prefers-reduced-motion` honoured (everything stays still)
- French, English, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek
- No external dependency: the header, the plan and the icons are drawn in SVG

### Radar Card

- **The plan**: the room from above, the radar at its top, a ring every metre (every 5 ft in feet), up to three people with their trail; green when they move, purple when they are still
- Under it, the speed and the distance of each one
- **The zones**: up to three rectangles, kept in the radar itself. The **Zones** button lets you drag a zone or one of its corners, add one, remove one; nothing is written before **Save**. With the keyboard: the arrows move the zone, with Shift they change its size
- **The day of each zone**: who is there and since when, how long it was occupied today and at what hours. A zone people only go through (a door) counts the passes instead
- Names and icons of the zones, and your **furniture** drawn on the plan
- The header follows the room: someone walks, someone sits, both or nobody, with the distance and the time over their heads

### Radar Mini Card

- The same header, and on one line the zone occupied and who moves. Nothing under it when the room is empty
- A detail button that unfolds the full card; a click anywhere outside folds it back

## Supported integrations

| Integration | What the cards show |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/images/esphome.png" alt="" width="16"> [ESPHome](https://www.home-assistant.io/integrations/esphome/) | The devices with an [LD2450](https://esphome.io/components/sensor/ld2450/): position, speed and distance of its three targets, its three zones and the people counted in each |

## Prerequisites

- Home Assistant 2026.11 or later
- An LD2450 in ESPHome with the **position of its targets** (`target_1` to `target_3`, `x` and `y`), found by the end of their entity ids (`…_target_1_x`)
- For the zones: the `number` entities `zone_1` to `zone_3` (`x1`, `y1`, `x2`, `y2`) and the `target_count` of each zone. Without them, the plan alone shows
- The recorder, for the day of the zones

The other radars of the family (LD2410, LD2412…) give a distance and no position: this card has nothing to draw with them.

<details>
<summary>What the card reads, in ESPHome</summary>

```yaml
sensor:
  - platform: ld2450
    target_count:
      name: Presence Target Count
    target_1:
      x: { name: Target-1 X }
      y: { name: Target-1 Y }
      speed: { name: Target-1 Speed }
      distance: { name: Target-1 Distance }
    # the same for target_2 and target_3
    zone_1:
      target_count: { name: Zone-1 All Target Count }
    # the same for zone_2 and zone_3

number:
  - platform: ld2450
    zone_1:
      x1: { name: Zone-1 X1 }
      y1: { name: Zone-1 Y1 }
      x2: { name: Zone-1 X2 }
      y2: { name: Zone-1 Y2 }
    # the same for zone_2 and zone_3
```

</details>

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-radar-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-radar-card` — Category: **Dashboard** (Lovelace)
3. Open **Radar Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you (`/local/community/ha-radar-card/radar-card.js`); the single file provides both cards.

### Manual

1. Download `radar-card.js` and the `radar-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-radar-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/radar-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Edit a dashboard, click **Add card** and search for **Radar Card** or **Radar Mini Card**. The mini card's editor also has the full card's options, used by its unfolded view. `furniture` is set in YAML only.

### Minimal

```yaml
type: custom:radar-card
```

```yaml
type: custom:radar-mini-card
```

### Zones and furniture

Positions are in metres from the radar: `x` to the right of the plan, `y` away from the radar.

```yaml
type: custom:radar-card
zone_1: Sofa
zone_2: Desk
zone_3: Entrance
furniture:
  - type: sofa
    x: 1.45
    y: 3.6
    width: 2.2
    depth: 1
  - type: door
    x: -0.6
    y: 5.75
    width: 0.65
```

### Full options

```yaml
type: custom:radar-card
device: 1a2b3c4d5e6f
title: Living room
show_title: true
show_subtitle: true
show_plan: true
show_zones: true
edit_zones: true
mirror: false
zone_1: Sofa
zone_1_icon: mdi:sofa-outline
illustration: true
illustration_theme: auto
language: en
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `device` | both | the first radar | The radar shown, when there are several: the id of its device (chosen by name in the editor) |
| `title` | both | area, else device | Card title |
| `show_title` | both | `true` | Show the title in the header; the status pill stays |
| `show_subtitle` | both | `true` | Show the line under the title |
| `show_plan` | both | `true` | The plan of the room |
| `show_zones` | both | `true` | The day of the zones |
| `edit_zones` | both | `true` | The **Zones** button that lets you draw them |
| `mirror` | both | `false` | Swap left and right, when people show on the wrong side |
| `zone_1`, `zone_2`, `zone_3` | both | `Zone 1`… | The name of each zone; its picture follows it (sofa, desk, door, bed, TV, kitchen, shower) in most languages of the card |
| `zone_1_icon`, `zone_2_icon`, `zone_3_icon` | both | from the name | An icon of your own |
| `furniture` | both | — | **YAML only.** A list of `type` (`sofa`, `bed`, `door`, `plant`, `round`, or nothing for a rectangle), `x`, `y` (its centre), `width` and `depth`, in metres. A sofa has its back at the bottom of the plan, or at the top with `back: top` |
| `illustration` | both | `true` | The illustrated header; `false` for a classic header with a round icon |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | `auto` (night with a dark theme, day with a light theme), `day` or `night` |
| `zoom` | mini | `true` | Detail button at the top right: unfolds the full card and back (`false` removes it) |
| `language` | both | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` |

## Screenshots

### Animations

A 6-second loop. With `prefers-reduced-motion`, everything stays still.

Someone walks, someone sits on the sofa:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner.gif" alt="header animation, someone walks and someone sits" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner-dark.gif" alt="header animation, someone walks and someone sits, dark theme" width="400"> |

Someone walks:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner-moving.gif" alt="header animation, someone walks" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner-moving-dark.gif" alt="header animation, someone walks, dark theme" width="400"> |

Someone sits still:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner-still.gif" alt="header animation, someone sits still" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner-still-dark.gif" alt="header animation, someone sits still, dark theme" width="400"> |

Nobody:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner-empty.gif" alt="header animation, nobody" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/banner-empty-dark.gif" alt="header animation, nobody, dark theme" width="400"> |

### Radar Card

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card.png" alt="radar card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-dark.png" alt="radar card, dark theme" width="400"> |

Drawing the zones:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-zones.png" alt="radar card, drawing the zones" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-zones-dark.png" alt="radar card, drawing the zones, dark theme" width="400"> |

Nobody in the room:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-empty.png" alt="radar card, nobody" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-empty-dark.png" alt="radar card, nobody, dark theme" width="400"> |

Classic header (`illustration: false`), no furniture:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-classic.png" alt="classic header" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/card-classic-dark.png" alt="classic header, dark theme" width="400"> |

### Radar Mini Card

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card.png" alt="mini card" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card-dark.png" alt="mini card, dark theme" width="380"> |

Nobody in the room:

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card-empty.png" alt="mini card, nobody" width="380"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card-empty-dark.png" alt="mini card, nobody, dark theme" width="380"> |

Unfolded with its detail button (top right; click it again or anywhere outside the card to go back):

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card-zoom.png" alt="mini card unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-radar-card/main/screenshots/mini-card-zoom-dark.png" alt="mini card unfolded, dark theme" width="400"> |

## How it works

### Still people

A person is still when the radar gives a speed under 5 cm/s. The LD2450 sometimes loses someone who does not move at all: ESPHome's presence timeout smooths it, and the card leaves out absences under a minute.

### The zones

The zones are those of the radar: what you draw is written to its `number` entities, and your automations use the same counts. A zone at 0, 0, 0, 0 is not set. The **zone type** of ESPHome is left as it is: with *Detection*, the radar only reports people inside its zones; with *Filter*, it ignores them there.

### The day

It comes from the history of the count of each zone, since midnight. Three stays or more, most of them under a minute and a half, make a zone of passage.

### Trademarks

ESPHome belongs to its respective owner; this project is not affiliated with it. The people and the room of the screenshots are fictional.

## Development

```bash
npm install
npm run build        # bundles src/ into dist/radar-card.js and stamps the version of package.json
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests, and the browser layout tests (Chromium through Playwright)
npm run screenshots  # renders the cards with mock data (scripts/screenshots/mock.mjs) into screenshots/, and the animation GIFs (needs ffmpeg)
```

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built file to the release, which is where the Marketplace installs it from. The **Screenshots** workflow renders the captures again on every pull request that changes the sources and commits them to its branch.

### Releasing

1. Bump `version` in `package.json` (and `package-lock.json`)
2. Add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-radar-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog section as notes, and attaches `radar-card.js` and its translation files

## Translations

The cards follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски (Serbian, Cyrillic) | `sr` |
| Srpski (Serbian, Latin) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-radar-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
