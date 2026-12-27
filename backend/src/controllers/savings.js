const { getUserSavingsReport } = require('../services/savingsReport');

async function getSavingsReport(req, res) {
  try {
   const userId = req.user?.userId;

   if (!userId) {
      return res.status(401).json({ error: "Unauthorized: User context missing" });
    }
    const report = await getUserSavingsReport(userId);
    res.status(200).json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = { getSavingsReport };