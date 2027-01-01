# Changelog

## 1.1.0 - 2027-01-01

### Features
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card and the mini card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.0.2 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.

## 1.0.1 - 2026-12-24

### Fixes

- The zones drawn are saved whole when the view is left at once; only the first corner was, and they could not be saved again before the page was reloaded

## 1.0.0 - 2026-12-24

### Features

- First version: `custom:radar-card` and `custom:radar-mini-card`, for the LD2450 of ESPHome, found by itself
- The room from above with up to three people as they move, their trail, their speed and their distance, in metres or in feet
- The three zones of the radar drawn on the plan with a finger, the mouse or the keyboard
- The day of each zone: since when, how long and at what hours it was occupied, or how many times people went through it
- Names, icons and furniture of your own
- Illustrated living room header that follows the room, by day and by night
