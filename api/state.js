// GET /api/state?mode=real|test  -> phase, and the nominees once they're locked. Never any counts.
const { send, mode, getConfig } = require("./_lib");
module.exports = async (req, res) => {
  try {
    const c = await getConfig(mode(req.query?.mode));
    send(res, 200, { phase: c.phase, nominees: c.phase === "nominate" ? null : c.nominees });
  } catch (e) { send(res, 500, { error: "server" }); }
};
