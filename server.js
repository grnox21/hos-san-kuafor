/**
 * Custom Node entrypoint for hosts that run "node <file>" directly instead
 * of "next start" (e.g. Hostinger's Node.js Application panel). Not needed
 * for Vercel or any host that runs `next start` itself — this file exists
 * only for that class of host. Build first with `next build`, then start
 * this file; it serves the already-built app.
 */
const next = require("next");
const http = require("http");

const port = process.env.PORT || 3000;
const app = next({ dev: false });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  http
    .createServer((req, res) => handle(req, res))
    .listen(port, () => {
      console.log(`San Coiffure ready on port ${port}`);
    });
});
