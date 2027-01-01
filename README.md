# vaazhthukal

A stack of cards with good words from strangers. Read one, share it, write one for whoever comes next,
or send one person a private note.
No login, no real name. Runs on a single Cloudflare Worker with D1, R2 and Browser Rendering.

## Run it

```bash
npm install
echo 'SALT=anything' > .dev.vars
npm run setup
npm run dev
```

Then open http://localhost:5192. `npm test` runs the tests.

## Host your own

1. `npx wrangler d1 create vaazhthukal` and put the id in `wrangler.jsonc`.
2. `npx wrangler r2 bucket create vaazhthukal-cards`
3. `npx wrangler d1 migrations apply DB --remote`
4. Change the domains under `routes` in `wrangler.jsonc`, change or remove the Umami analytics tag in `src/views.js`, then `npm run deploy`.
5. `npx wrangler secret put SALT` with a long random value. It keeps report hashes private.

A card is taken down after three different people report it. To take one down yourself:

```bash
npx wrangler d1 execute DB --remote --command "UPDATE wishes SET hidden = 1 WHERE id = 'the-id'"
```

## How it is put together

| File | Job |
| --- | --- |
| `src/worker.js` | Routes, database, share pictures |
| `src/views.js` | All HTML, drawn on the server |
| `src/wish.js` | Cleaning and checking what people write, and how each card looks |
| `src/art.js`, `src/style.css` | Drawings and styles |
| `public/actions.js` | Reactions and sharing |
| `public/card.js` | The card on the table |
| `public/wall.js` | Opening a card from the wall without leaving the page |
| `public/deck.js` | Flicking through cards |
| `public/write.js` | The card you write on, and picking its design |

Reading, writing and reporting work without JavaScript. There are no runtime dependencies.

- Private notes live in their own table, `notes`, and have longer ids. They never reach the wall, search engines or analytics. Anyone with the link can read one, and a single report takes it down.
- To add a card design, draw it in `src/art.js` and name it in `DESIGNS` in `src/wish.js`.
- When the look of a card changes, raise `DRAWING` in `src/views.js` so chat apps fetch new pictures.
- Reports and reactions store only salted hashes, never an address or a browser id.
- Reactions are limited to ones that can't be used to mock somebody.
- Links and phone numbers are refused. Bare `.in` and `.me` are allowed because "rest.In time" is usually a missing space.

## Licence

[MIT](LICENSE). The fonts, Arima and Geist, are under the SIL Open Font License.
