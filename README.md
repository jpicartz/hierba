# Hierba

A recovery companion for a 12-month ACL comeback (ACL reconstruction, Lemaire tenodesis and meniscus repair). Built for one user first: me.

*Hierba mala nunca muere.*

## What it does
- **Today:** day count, healing phase, five body systems (knee, protein, upper body, rhythm, mind), and a hand-drawn weed grown from real data. Time grows the stem, full days grow leaves, held days grow roots. A swelling setback makes it droop, never die.
- **Guided knee blocks:** a dark, eyes-closed screen with a calm voice counting reps and holds (English or Spanish), a wake lock, and a foot check three times a day that routes any "no" to the danger signs.
- **Surgeon's limits as locks:** squeezes, straight-leg raises, opening the brace, bending and standing on the leg are all off until a yes is recorded in Settings. Locked things are hidden, not warned about.
- **Sunday log and herbarium:** each Sunday presses one page with that week's measurements, the weed as it stood, and one line. Day-by-day charts show gaps where nothing was logged.
- **Biology cards:** a short read with an interactive diagram, each with sources. Cards not yet compared with their sources say so on screen. Some diagrams use your own logs.
- **Questions for the surgeon:** collect them as they come, then show them in Spanish during the visit and write the answers down right after.
- **Danger signs:** a fixed list from the plan, with no logic. The app never decides that a symptom is fine.

## Principles
- Not a medical device: no doses and no diagnoses, and the surgeon and PT always decide. Gates are recorded, never decided by the app.
- Local-first: all data stays in this device's localStorage, and you can export it as JSON.
- Low screen time by design: check-ins take about 60 seconds, and blocks are audio-guided.
- English and Spanish from day one.
- Herbario theme by day, Noche after sunset.

## Run
```bash
npm install
npm run dev -- --port 3400   # also on your LAN, for the phone
npm test                     # vitest
npm run build
```

Stack: Vite, React 19, TypeScript, and vite-plugin-pwa. Plain CSS with no UI or animation libraries.
