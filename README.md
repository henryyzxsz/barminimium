# Meeple

A local budgeting demo with a simple dashboard, calm language, and smooth transitions. It uses fictional data so you can explore the experience without connecting an account.

## Run locally

Requires a current Node.js installation. There are no package dependencies to install.

```sh
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Keep the terminal running while using the demo; press Ctrl+C to stop the server.

## Front page

The [front page](http://localhost:5173/) starts with a 24-second animated Meeple ad. Every visit to this address begins with the intro, even with a saved budget. The ad uses the original fictional sample month. **Open dashboard** and **Skip intro** take you straight to [Overview](http://localhost:5173/#overview). The **Home** link and Meeple logo bring you back to the front page.

- Drag or click the floating objects. Move the pointer to shift the scene.
- Use the timeline to jump between scenes. Space plays or pauses, the left and right arrows seek, M toggles sound and Escape skips to the dashboard.
- Audio starts muted. With reduced motion enabled, the ad opens on the final card and waits for playback.
- The closing card stays on screen until you choose an action.

## Budget performance

[Overview](http://localhost:5173/#overview) opens with the one-month chart. Choose 1D, 1W, 1M, 3M, YTD or ALL. Hover over the line to compare planned and recorded spending through that point. Click to pin the breakdown, use the arrow keys to step through points and press Escape to return to the period total. Selecting the current range again replays its animation.

Every range starts fresh. The line shows planned spending to date minus expenses in that range. A positive value is the amount under plan. We count the Home & bills limit on the first day of each month and distribute other limits evenly by day. The percentage divides the difference by that period’s planned spending. Contributions are tracked separately. The monthly bar below the chart always compares recorded spending with the full selected month’s limits.

The initial range ends on the sample date, October 24, 2026. 1D shows the day’s plan and each expense in entry order because entries have dates only. The month and three-month ranges end on the selected cutoff, with completed months aligned to the calendar. YTD begins on January 1, and ALL begins with the earliest tracked month. Months without expense records are skipped. The demo includes fictional expenses from July 2025 onward. Older saved demos receive sample history only in previously unoccupied months.

## Try the demo

- Select **Replay month** on Overview or My budget. Play or drag through recorded days, then close the player to return to full totals.
- Check the projected percentage in the expense, category limit, and savings contribution forms before saving.
- Add an expense, open an activity entry, and edit its details.
- Watch the overall spending bar and category percentage rings animate together.
- Change category limits and see the spending plan update. Category cards show percentages; dollar amounts are available in their editing dialogs.
- Create savings goals and record contributions.
- Browse monthly activity and filter or search expenses.
- Complete a short weekly check-in with a clear stopping point.
- Open Preferences to minimize motion or reset the original sample data.
- Open “Behind the design” for the research behind the interface.

Changes are saved in this browser using `localStorage`. The interface also respects the operating system's reduced-motion preference. The visual design is focused on desktop, with responsive layouts for smaller screens.

## What the numbers mean

The starting budget belongs to Jamie, a fictional person, and is dated **October 24, 2026**. The demo assumes **$5,200 of income in each sample month**. Category limits are shared across months; recorded expenses and contributions are filtered by month.

The overall spending percentage is recorded expenses divided by the total of all category limits. Each category ring uses its own limit. Empty categories show 0%; spending above a limit keeps its actual percentage while the ring stops at a full circle. Spending without a limit is labeled “No budget set.”

“Left after spending & savings” is income minus recorded expenses and that month's savings contributions. It is a planning amount, not a bank balance. Upcoming reminders are not deducted until recorded as expenses. Goal balances can include savings from before the selected month, while “Set aside” shows contributions in that month.

There is no connected bank, account system, financial backend, or real money transfer. Entries and preferences stay in browser storage, which can be cleared by the browser or through the demo reset. This is a prototype for exploring budgeting interactions, not a production financial service.

## Static build

Run `npm run build` to refresh `dist/` for the Cloudflare assets configuration in `wrangler.jsonc`. The build runs locally and does not publish anything. Fonts, music and artwork are all local.

## Checks

```sh
npm test
npm run check
```

The fourteen tests cover sample totals, expense updates, goal funding, monthly separation, invalid input, category allocation, goal/check-in behavior, storage recovery, replay, chart periods, date boundaries and sample history migration. The syntax check covers the app, intro, soundtrack, replay, chart, sample history, build and local server. The demo has also been checked in a browser; these checks do not establish production readiness or exhaustive device coverage.

Read [RESEARCH.md](RESEARCH.md) for sources, evidence limits, and design interpretations.
