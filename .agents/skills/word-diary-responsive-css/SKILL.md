---
name: word-diary-responsive-css
description: Use for Word Diary UI changes and reviews involving React layouts, Tailwind, shared CSS, or responsive behavior.
---

# Word Diary responsive CSS

Inspect the affected route, a comparable component, and the usage comments in `src/app/globals.css`. When changing a shared rule, find and verify each consumer.

## Layout and scrolling

- For page content inside the root scroller in `src/app/layout.tsx`, let layouts shrink with their parent down to `--app-min-width` (25.5rem, normally 408px including gutters). Below it, preserve layout, type, spacing, and control sizes and let the root scroller handle horizontal overflow.
- Keep modal panels within the viewport. Preserve the inner content’s minimum width, let the content scroll on either axis as needed, and keep the close button outside that scroller.
- Size from the parent using CSS and the existing breakpoints. Avoid viewport-width sizing, JavaScript measurements, and nested horizontal scrollers in cards or control groups.
- Let prose and multiword display names wrap. Keep action labels on one line and follow the affected component’s wrapping behavior for long words and identifiers. Stack form fields vertically and keep touch controls usable without hover.

## Shared styles

- Prefer inline Tailwind. Extract a named pattern when at least two distinct components share it. Keep shared defaults in `@layer components`, single-purpose utilities in `@layer utilities`, and local overrides at the call site.
- Reuse the paper, ink, sage, brass, and danger tokens. Match a comparable screen’s typography, gradients, corners, and shadows. Keep radii stable across breakpoints and loading states consistent with loaded content.
- Preserve focus rings and existing accessibility attributes. Scope changes to those attributes to explicit accessibility work.
- Use 100ms color transitions for actions, with immediate pressed feedback. Gate custom hover styles with `@media (hover: hover)` and keep disabled controls in their resting colors.

## Browser verification

Check affected screens at the compact minimum, below it, and at wider breakpoints. Below the minimum, verify that only the visible area narrows. Exercise the content and interaction states the change affects. At narrow widths and short heights, check that long content stays readable and controls remain reachable. Report the viewport sizes and states checked, along with any coverage gaps.
