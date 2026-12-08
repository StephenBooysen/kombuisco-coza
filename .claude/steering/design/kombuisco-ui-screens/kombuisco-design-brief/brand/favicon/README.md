---
type: Steering
title: KombuisCo favicon
description: 'How to add the KombuisCo favicon and app icons to the web portal''s head.'
tags: [kombuisco, steering, design]
---

# KombuisCo favicon

Add to the `<head>` of the web portal:

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#C2471F">
```

- `favicon.svg`: the small mark (8-point grid, 7 stakes) drawn for 16 to 32 px. Switches to the lighter dark-theme colours on its own.
- `favicon.ico`: 16, 32 and 48 px, for older browsers.
- `icon.svg`: the full 11-stake mark, for 64 px and up.
- `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`: home-screen and PWA icons.
- `icon-128.png` plus `fav-16.png`, `fav-32.png`, `fav-48.png`: Chrome extension `manifest.json` "icons" (16, 32, 48, 128) and the toolbar action icon.

VS Code extension: use `icon-128.png` as the marketplace icon. The activity-bar icon should be a single-colour version; ask and I'll export it.
