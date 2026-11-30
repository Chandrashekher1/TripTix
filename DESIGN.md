# TripTix design system

## Product

TripTix helps people find intercity bus trips, compare schedules, reserve seats, pay, and keep their booking details handy. The interface is a contemporary station timetable: clear, composed, and easy to scan while planning a trip.

## Visual direction

Use the stationmaster’s ledger register defined in `.design-register.md`. Favor printed wayfinding over travel-app gloss. Keep each screen centered on its task and real data. The home screen is led by the route search; results are led by the departure table; booking screens are led by the seats or passenger form.

## Color

| Token | Value | Use |
| --- | --- | --- |
| Paper | `#F3F0E7` | Page background |
| Chalk | `#FCFBF7` | Inputs and surfaces |
| Ink | `#252B25` | Headings and primary text |
| Stone | `#646A61` | Supporting text |
| Pine | `#285A43` | Primary actions, links, route marks |
| Oxide | `#A64D39` | Errors and urgent exceptions |
| Line | `#D9D5CA` | Dividers and borders |

Do not add gradients or extra accent colors. Use pine and oxide sparingly; labels and icons must also communicate state.

## Typography

Use the platform sans-serif stack for body copy, controls, and data. Use Georgia for large display headlines only. Set time, price, seat, and booking reference fields with tabular numerals where available. Body text should remain at least 16px; labels may be 12–14px when paired with visible field names.

## Layout

Use a 4px spacing rhythm and a centered content width near 1120px. Align route fields and travel results on a consistent grid. Use whitespace and thin horizontal rules to organize information. Keep mobile layouts single-column and prevent horizontal scrolling.

## Components

- Navigation: simple wordmark, active route underline, and one sign-in/profile action.
- Search: visible From, To, and Date labels, then one pine submit button. Errors sit beside the form.
- Results: departure rows with operator, times, duration, fare, and one seat-selection action.
- Panels: chalk surface, one-pixel line, 8px corners, no shadow.
- Inputs and buttons: 4px corners, clear focus rings, minimum 44px target height.
- Toasts: short, task-specific confirmation or error; do not duplicate inline errors.

## Motion and feedback

Use only short color and opacity transitions. Respect `prefers-reduced-motion`. Keep loading states in the control being updated and reserve space for asynchronous content.

## Accessibility and responsive behavior

Maintain at least 4.5:1 text contrast, visible labels, keyboard focus, 44px touch targets, and descriptive icon-button labels. Never rely on color alone. On small screens, stack the search fields and trip details while preserving the route, date, fare, and primary action.

## Avoid

Gradients, glows, glass blur, decorative 3D, fake social proof, unsupported metrics, emoji icons, oversized marketing copy, and repeated floating cards.
