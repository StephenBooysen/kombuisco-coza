// About this engine, and its summary. The API areas (board, specs, architecture, …) get their own
// files from P1 on (structure.md §2).

/** The other apps this engine calls. Any of them may be missing (standalone, or not started), so say which. */
const PARTNERS = ['workflows', 'teammates'];

export function systemRoutes({ host, about, summary }) {
  const router = host.express.Router();

  router.get('/about', host.requireRole('read'), (req, res) => {
    // Resolved per request, not at register(): the other apps may mount after this one.
    const connected = Object.fromEntries(PARTNERS.map((name) => [name, Boolean(host.service(name))]));
    res.json({ ...about, connected });
  });

  /** Agents on duty and this month's spend against the budget (the Overview page and the status card). */
  router.get('/summary', host.requireRole('read'), async (req, res) => {
    res.json(await summary.summary(req.person));
  });

  return router;
}
