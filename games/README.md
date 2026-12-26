# X HORIZON Gaming Console

GitHub Pages hosts `index.html`. The X HORIZON website embeds that single URL, so future changes in this repository appear after the Pages deployment without editing Odoo again.

## Add a game

- Create a folder `games/<lowercase-hyphenated-id>/`. Its entry point defaults to `index.html`.
- Keep game-specific content together: `assets/`, `models/`, `maps/`, `sounds/`, and any source scripts or styles. Use relative paths within the game folder. Include only original or properly licensed assets, with a game-level credits file where applicable.
- Add one object to `games/catalog.json`:

```json
{
  "id": "example-id",
  "title": "Game title",
  "description": "Short description",
  "category": "Space experience",
  "entry": "index.html",
  "cover": "assets/cover.webp"
}
```

The example is documentation only; it is not a published game. The catalog must be a JSON array. A cover is optional. Publish actual games only after testing their standalone entry and embedded player on desktop and mobile. Clicking Play opens the game inside the console and returning to the library unloads the game iframe. No databases, subscriptions, accounts or external music/services are required.
