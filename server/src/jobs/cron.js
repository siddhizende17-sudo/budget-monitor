const cron = require('node-cron');
const { runFullAnomalySweep } = require('../services/anomalyDetection.service');

/**
 * Scheduled Jobs
 * - Daily anomaly sweep at 2:00 AM
 * - Utilization recalculation on all active budgets
 */
const startCronJobs = () => {
  // Daily sweep at 2:00 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('[CRON] Daily anomaly detection sweep triggered at', new Date().toISOString());
    await runFullAnomalySweep();
  });

  // Hourly utilization refresh for active budgets (lighter sweep)
  cron.schedule('0 * * * *', async () => {
    console.log('[CRON] Hourly utilization refresh triggered');
    await runFullAnomalySweep();
  });

  console.log('✅ Cron jobs scheduled: daily anomaly sweep (2:00 AM), hourly utilization refresh');
};

module.exports = { startCronJobs };
