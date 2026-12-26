require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

// Override with test database to ensure isolated test runs
process.env.MONGODB_URI = 'mongodb://localhost:27017/budget-monitor-test';

const mongoose = require('mongoose');

const TEST_DB = process.env.MONGODB_URI || 'mongodb://localhost:27017/budget-monitor-test';

beforeAll(async () => {
  await mongoose.connect(TEST_DB);
  console.log('✅ Test DB connected');
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  console.log('🗑️  Test DB cleaned up');
});

module.exports = { mongoose };