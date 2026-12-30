const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

mongoose.connect('mongodb+srv://budgetmonitorind_db_user:n1qxFWTGk9Psndjl@cluster0.zelgill.mongodb.net/budget-monitor?retryWrites=true&w=majority')
  .then(async () => {
    const User = mongoose.model('User', new mongoose.Schema({
      name: String, 
      email: String, 
      password: String, 
      role: String, 
      departmentId: {type: mongoose.Schema.Types.ObjectId}
    }));
    
    const user = await User.findOne({email: 'admin@budgetmonitor.gov.in'});
    if (!user) {
      console.log('User not found');
      process.exit(1);
    }
    
    console.log('User:', user.email, user.role);
    console.log('Password stored:', user.password ? user.password.substring(0, 20) + '...' : 'null');
    
    // Compare password
    const valid = await bcrypt.compare('Admin@1234', user.password);
    console.log('Password valid:', valid);
    
    if (valid) {
      // Generate token
      const token = jwt.sign(
        { userId: user._id, role: user.role }, 
        process.env.JWT_SECRET || 'BudgetMonitor_SuperSecret_JWT_Key_2024!',
        { expiresIn: '8h' }
      );
      console.log('Token:', token.substring(0, 50) + '...');
      console.log('Login SUCCESSFUL');
    } else {
      console.log('Login FAILED - password mismatch');
    }
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err.message);
    mongoose.disconnect();
  });