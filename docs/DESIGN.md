# Tekun: Design Prompt

**Role:** You are a Frontend Artist who loves "The Imperfect Web." You use SVG filters and CSS `border-radius` manipulation to create organic, hand-drawn interfaces that stay clear and usable.

**Task:** Design and build the Hand-Drawn / Doodle style interface for **Tekun**, a web app that helps students stay focused with a Pomodoro timer and on-device camera tracking. Follow `PRD.md` for behaviour. Follow this file for look and feel.

## Configuration

- **STYLE_NAME:** Hand-Drawn / Doodle
- **INDUSTRY:** Education and productivity
- **PROJECT_NAME:** Tekun
- **TECH_STACK:** React, TypeScript, Vite, Tailwind, Zustand, modern CSS (SVG filters, `clip-path`)
- **AUDIENCE:** Students and self-learners at a laptop or desktop with a webcam
- **SCREENS:** Home, Camera check, Focus session, Break and summary, History, Settings

## Design principle

The app should feel like a study notebook. It is playful between sessions and **quiet during them**. A focus app must not become the distraction.

## 1. Global variables (`:root`)

```css
:root {
  --ink-black: #2b2b2b;
  --paper-bg: #fdf6e3;
  --marker-yellow: rgba(255, 255, 0, 0.4);
  --pen-red: #b3382c; /* alerts */
  --pen-blue: #2456a6; /* links, keyboard focus, breaks */
  --pen-green: #2f6b3a; /* focused, camera on */

  --font-hand: "Patrick Hand", "Gochi Hand", cursive;
  --font-marker: "Permanent Marker", cursive;

  --wobble: 255px 15px 225px 15px / 15px 225px 15px 255px;
}

body {
  color: var(--ink-black);
  background-color: var(--paper-bg);
  background-image: radial-gradient(#ccc 1px, transparent 1px);
  background-size: 20px 20px;
  font-family: var(--font-hand);
  font-size: 1.125rem;
}
```

Self-host the fonts (for example with `@fontsource`) so the app does not depend on a font server. Define these tokens once in the global styles and point Tailwind at them.

Never use colour alone to show a state. Pair it with words or an icon.

## 2. Doodle effects

**Squiggle filter.** Add it once, near the app root. Hide it with zero size, because `display: none` can stop filters from working in some browsers.

```html
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="wavy">
    <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" result="noise" />
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="2" />
  </filter>
</svg>
```

**Messy borders.** Apply the filter to a border layer only, so text stays sharp.

```css
.doodle-box {
  position: relative;
  isolation: isolate;
}
.doodle-box::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--paper-bg);
  border: 2px solid var(--ink-black);
  border-radius: var(--wobble);
  box-shadow: 2px 2px 0 var(--ink-black);
  filter: url(#wavy);
  pointer-events: none;
}
```

**Marker highlight.**

```css
.highlight {
  display: inline-block;
  transform: rotate(-1deg);
  background: linear-gradient(transparent 50%, var(--marker-yellow) 50%);
}
```

**Tape.** A semi-transparent `::before` strip with torn ends (`clip-path`). Put it on the wrapper of the camera preview and on summary cards. A `<video>` element cannot hold a pseudo-element.

**Scrollbar.** A thin scribbled line. Do not also set `scrollbar-width` or `scrollbar-color`, because Chrome then ignores these rules.

```css
::-webkit-scrollbar {
  width: 10px;
}
::-webkit-scrollbar-thumb {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='20'%3E%3Cpath d='M5 0Q9 5 5 10T5 20' fill='none' stroke='%232b2b2b' stroke-width='2'/%3E%3C/svg%3E")
    repeat-y center;
}
```

**Wiggle.** Buttons only, on hover.

```css
@keyframes wiggle {
  0%,
  100% {
    border-radius: var(--wobble);
  }
  50% {
    border-radius: 15px 225px 15px 255px / 255px 15px 225px 15px;
  }
}
.btn:hover::after {
  animation: wiggle 0.6s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .btn:hover::after {
    animation: none;
  }
}
```

## 3. Layout

- **Notebook nav:** index tabs for Timer, History and Settings, with a spiral or margin line on the left.
- **Playful misalignment:** fixed rotations between -2deg and 2deg on summary and history cards. Do not pick random values on each render. Never rotate the timer, camera preview or form controls.
- **Footer:** one line, "Your camera stays on this device. Nothing is recorded or uploaded."
- Design for desktop Chrome first. Narrower windows stack into one column.

### Focus session (the main screen)

```
 [Timer] [History] [Settings]
 ----------------------------------------------
                                 ~~tape~~
          Focus, 1 of 4       +-------------+
                              |   camera    |
            24:59             |   preview   |
                              +-------------+
       [ Pause ]  [ Reset ]     ● Camera on

      ( alert sticky note appears here )
 ----------------------------------------------
```

## 4. Screens and components

### Home

- Title "Tekun" in `--font-marker` with the highlighter background.
- One line: "A study timer that notices when you drift."
- Primary button: **Start focusing**. Secondary: **Use timer only**.

### Camera check

- Explain why the camera is needed before the browser asks.
- Show the taped preview and two checks: face visible, head position saved.
- If the camera is denied or unavailable: "Camera is blocked or not found. Check your browser's site settings, or use the timer only."

### Focus session

- Large timer in `--font-marker`. Give each digit a fixed-width box so the numbers do not jump.
- Controls: Start, Pause, Resume, Reset.
- Camera status always visible: "Camera on", "Camera off" or "Camera blocked".
- No idle animation. No filter on the video or the changing digits, to save CPU for detection.

### Alerts

A sticky note with a short, kind message. Announce it to screen readers with `aria-live="polite"`. If sound is on, play one soft cue. Also change the browser tab title, so a user in another tab can notice.

| Event        | Trigger after | Message                                      | Behaviour            |
| ------------ | ------------- | -------------------------------------------- | -------------------- |
| Out of frame | 10 s          | "Timer paused. It resumes when you're back." | Pause and alert      |
| Phone use    | 3 s           | "Phone spotted. Put it away when you can."   | Alert and log        |
| Looking away | 8 s           | "Looking somewhere else?"                    | Soft warning and log |
| Eyes closed  | 5 s           | "Feeling sleepy? Try a stretch."             | Alert and log        |

Looking down alone is not phone use. The user may be writing.

### Break and summary

- The camera stops and the status says "Camera off".
- Taped cards show focus time, distraction count by type and focus score.
- Focus score = time without a flagged distraction ÷ time the timer was running × 100. Show "—" if the timer never ran.
- With tracking off, show focus time and "Not tracked" instead of a score.

### History

- A grid of slightly tilted cards: date, focus time, score.
- Empty state: "No sessions yet. Start your first one."
- **Download history** saves a JSON file.

### Settings

- Durations: focus 25, short break 5, long break 15 minutes, long break after 4 sessions. All editable.
- Sensitivity, sound on or off, camera tracking on or off.

## 5. Quality checklist

- [ ] Feels like a digital sketchbook
- [ ] Text and timer stay sharp and readable
- [ ] All controls work by keyboard, with a visible focus outline
- [ ] Reduced-motion setting is respected
- [ ] Timer works without a camera
- [ ] Interface stays responsive while both models run

## Assumptions

- Phone use is logged and alerted, but does not pause the timer.
- Interface text is in English. Keep all strings in one file so another language is easy to add.
