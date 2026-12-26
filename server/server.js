require('dotenv').config();
const app = require('./src/app');
const mongoose = require('mongoose');
const { startCronJobs } = require('./src/jobs/cron');

const PORT = process.env.PORT || 5001;
const isProduction = process.env.NODE_ENV === 'production';
if (isProduction && !process.env.MONGODB_URI) {
  console.error('MONGODB_URI must be configured in production.');
  process.exit(1);
}
if (isProduction && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  console.error('JWT_SECRET must contain at least 32 characters in production.');
  process.exit(1);
}
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/budget-monitor';

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
    startCronJobs();
    const server = app.listen(PORT, () => {
      console.log(`🚀 Budget Monitor API running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
    });
    const shutdown = () => {
      server.close(() => {
        mongoose.disconnect()
          .then(() => process.exit(0))
          .catch((err) => {
            console.error('❌ MongoDB disconnect failed:', err.message);
            process.exit(1);
          });
      });
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  })
  .catch((err) => {
    console.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  });
