# vaazhthukal

A tree full of good wishes from strangers. Shake it and one falls. Leave one for whoever comes next.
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
4. Change the domains under `routes` in `wrangler.jsonc`, then `npm run deploy`.
5. `npx wrangler secret put SALT` with a long random value. It keeps report hashes private.

A wish comes off the tree after three different people report it. To take one down yourself:

```bash
npx wrangler d1 execute DB --remote --command "UPDATE wishes SET hidden = 1 WHERE id = 'the-id'"
```

## Licence

MIT. The fonts, Arima and Geist, are under the SIL Open Font License.
