---
name: "Lesua — Warm Sisterly Support System"
description: "A warm, calm, Amharic-first mobile design system for Lesua, built with soft cream surfaces, burnt terracotta accents, warm espresso typography, and generous 48px+ touch targets."
---

## Overview

Lesua ("Here for her, at her pace.") is a mobile-first Telegram Mini App for women in Ethiopia. The visual language is warm, grounded, and unhurried—like sitting with a kind older sister over tea. It avoids clinical coldness, urgent red alarms, and dense interfaces. Every screen prioritizes one calm primary action, generous breathing room, readable Amharic (`Noto Sans Ethiopic`) and English typography, and 16–20px rounded cards on a soft cream canvas.

## Colors

The palette is strictly warm-toned: no pure `#000000`, no cool grays, and no red or alarm styling anywhere.

- **Surface & Cards:** Warm Cream (`#FFF5E9`) forms the welcoming page canvas, with Pure Off-White (`#FFFFFF`) cards and Soft Peach (`#FAD2B8`) feature cards.
- **Primary Accent:** Soft Orange (`#F4A261`) anchors primary buttons and active accents, paired with Dark Brown (`#49352A`) text for clear, gentle contrast.
- **Text & Borders:** Dark Brown (`#49352A`) for primary text, Warm Taupe (`#756A64`) for secondary text, and Warm Sand (`#ECE4DD`) for soft borders and dividers.
- **Icon Tints:** Muted Sage (`#E8EFE8`) and Dusty Rose (`#F4E6E6`) provide calm, non-alarming icon containers.

```yaml
colors:
  surface: "#FFF5E9"
  on-surface: "#49352A"
  surface-card: "#FFFFFF"
  on-surface-card: "#49352A"
  surface-peach: "#FAD2B8"
  on-surface-peach: "#49352A"
  primary: "#F4A261"
  on-primary: "#49352A"
  secondary-text: "#756A64"
  sage-tint: "#E8EFE8"
  on-sage-tint: "#49352A"
  rose-tint: "#F4E6E6"
  on-rose-tint: "#49352A"
  outline: "#ECE4DD"
  ussd-screen: "#EFECE6"
  ussd-keypad: "#E4DED7"
```

## Typography

**Noto Sans Ethiopic** is the primary typeface across headlines and body copy so Amharic script and Latin characters sit harmoniously together on 360px mobile screens. **Noto Sans Mono** is used for case codes, PINs, and USSD simulator text. Body text is at least `16px` with `1.5` line height (`24px`), and captions/labels are at least `14px` so every line remains comfortable to read.

```yaml
typography:
  display-lg:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.25px
  display-lg-mobile:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 27px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  label-md:
    fontFamily: "Noto Sans Ethiopic"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Noto Sans Mono"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0.5px
```

## Layout & Spacing

Mobile screens are designed for a **360px–390px** fluid single-column layout with `16px` horizontal page padding and generous vertical spacing (`16px`–`24px` between cards) to accommodate longer Amharic words without crowding or horizontal overflow. All interactive tap targets (buttons, nav items, chips, choice cards) have a minimum height of `48px`. Desktop admin screens use a quiet `1280px` max-width container.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 16px
  tap-target: 48px
```

## Elevation & Depth

Depth is achieved primarily through warm tonal layering (`#FBF9F6` canvas → `#FFFFFF` or `#F9E8DC` cards) and `1px` Warm Sand (`#ECE4DD`) borders. Shadows are extra-soft, warm-tinted (`rgba(42, 35, 32, 0.05)`), and never harsh or cool-toned.

## Shapes

All cards, buttons, and containers use generous rounded corners (`16px` to `20px`) to reinforce a soft, approachable feel. Pills and chips use `9999px`.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are gentle, unhurried, and respect `prefers-reduced-motion`. Nothing autoplays, flashes, or pulses urgently. Only `transform`, `opacity`, and `color` animate.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, calm, respectful, and honest—like a trusted older sister. Never clinical, bureaucratic, or alarming.
- **Safety Language:** Always use neutral terms like **Close** (never "Exit" or "SOS"), **Private mode: Close • Cover • Clear**, and plain honesty about demo/unverified states.
- **Voice Features:** Every audio/voice control is a clearly labelled button (icon + words, e.g. "Listen" / "Ask by voice"). Nothing autoplays.
- **Cover Mode:** Uses ordinary jobs-and-learning language only—zero mention of violence, abuse, report, survivor, shelter, safe, or support.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Banner** → `@components/banner.html` — `banner-info`, `banner-with-action`, `banner-dismissible`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
