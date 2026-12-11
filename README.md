# Beach Tycoon — Juice Stand to Beach Club

A single-player 2D browser tycoon game. Start with a sunny **Juice Stand**, where customers walk up, order from your menu, and a server delivers their food — leaving cash on the counter when they're happy. Upgrade equipment, hire servers, tune prices, and expand down the coastline until you open the **Palm Beach Club**.

## How it works

- **Customers** sit at tables and show their food choice in a thought bubble.
- **Choose matching food** from the visible tray below the beach, then click or tap that guest once their order is ready. Incorrect food is rejected without spending cash.
- **Servers** deliver only the orders you assign. The owner works free; hiring adds parallel delivery capacity.
- Nothing is served automatically, including at other venues or while offline. Cash is awarded after a successful delivery and meal.
- When served, the customer leaves **cash + tip** and walks away happy.
- If service is too slow, the customer's **patience runs out** and they leave angry — no cash.
- **Upgrade** to increase sale value, prep speed, and customer patience.
- **Hire servers** to handle more orders in parallel (each costs a wage per second).
- **Adjust prices** — higher prices mean bigger sales but fewer arrivals.

## Run locally

```bash
npm install
npm run dev
```

## Verify (typecheck + unit tests + production build + browser tests)

```bash
npm run verify
```

## Deploy (Vercel)

```bash
npx vercel --prod
```

The build output is a static bundle in `dist/` and requires no backend or database. Progress saves automatically in `localStorage`; there are no automatic offline earnings.
