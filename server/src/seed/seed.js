require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const Department = require('../models/Department');
const ThresholdConfig = require('../models/ThresholdConfig');

/**
 * Seed demo accounts, departments, and default detection thresholds.
 * Financial records are deliberately not generated: they must come from verified sources.
 */

const departments = [
  { name: 'Ministry of Finance', code: 'MOF', description: 'Central fiscal management and revenue collection' },
  { name: 'Ministry of Health', code: 'MOH', description: 'Public health infrastructure and welfare programs' },
  { name: 'Ministry of Education', code: 'MOE', description: 'Primary, secondary, and higher education' },
  { name: 'Ministry of Infrastructure', code: 'MOI', description: 'Roads, highways, and urban development' },
  { name: 'Ministry of Defence', code: 'MOD', description: 'National security and defence procurement' },
  { name: 'IT & Digital Services', code: 'IDS', description: 'Government digital transformation initiatives' },
];

const users = [
  { name: 'Priya Sharma', email: 'admin@budgetmonitor.gov.in', password: 'Admin@1234', role: 'Admin' },
  { name: 'Rajesh Gupta', email: 'finance@budgetmonitor.gov.in', password: 'Finance@1234', role: 'Finance Officer', deptCode: 'MOF' },
  { name: 'Anita Rao', email: 'head.health@budgetmonitor.gov.in', password: 'Health@1234', role: 'Department Head', deptCode: 'MOH' },
  { name: 'Vikram Singh', email: 'head.edu@budgetmonitor.gov.in', password: 'Edu@12345', role: 'Department Head', deptCode: 'MOE' },
  { name: 'Deepa Nair', email: 'finance2@budgetmonitor.gov.in', password: 'Finance@5678', role: 'Finance Officer', deptCode: 'MOI' },
  { name: 'Arjun Mehta', email: 'head.defence@budgetmonitor.gov.in', password: 'Def@12345', role: 'Department Head', deptCode: 'MOD' },
  { name: 'Sanjay Kumar', email: 'head.it@budgetmonitor.gov.in', password: 'IT@123456', role: 'Department Head', deptCode: 'IDS' },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/budget-monitor');
    console.log('🗄️  Connected to MongoDB');

    const createdDepts = await Promise.all(departments.map((department) =>
      Department.findOneAndUpdate(
        { code: department.code },
        { $setOnInsert: department },
        { new: true, upsert: true, runValidators: true }
      )
    ));
    const deptMap = Object.fromEntries(createdDepts.map((d) => [d.code, d]));
    console.log(`✅ Verified ${createdDepts.length} departments`);

    const createdUsers = [];
    for (const u of users) {
      const deptId = u.deptCode ? deptMap[u.deptCode]?._id : undefined;
      let user = await User.findOne({ email: u.email });
      if (!user) {
        user = await User.create({ name: u.name, email: u.email, password: u.password, role: u.role, departmentId: deptId });
      }
      createdUsers.push(user);
    }
    console.log(`✅ Verified ${createdUsers.length} demo users`);

    await ThresholdConfig.findOneAndUpdate(
      { name: 'Default' },
      {
        $setOnInsert: {
          name: 'Default',
          underUtilizationThreshold: 40,
          periodElapsedThreshold: 70,
          overspendingThreshold: 100,
          spikeMultiplier: 3,
          spikeLookbackDays: 30,
        },
      },
      { new: true, upsert: true, runValidators: true }
    );
    console.log('✅ Verified default threshold configuration');
    console.log('ℹ️  No budget or expenditure records were generated; import verified financial data separately.');

    console.log('\n🎉 Seed complete! Login credentials:');
    console.log('   Admin:           admin@budgetmonitor.gov.in / Admin@1234');
    console.log('   Finance Officer: finance@budgetmonitor.gov.in / Finance@1234');
    console.log('   Dept Head:       head.health@budgetmonitor.gov.in / Health@1234');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  }
};

seed();
