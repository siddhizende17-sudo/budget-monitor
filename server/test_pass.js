const mongoose = require('mongoose');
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
    console.log('User found:', user ? 'yes' : 'no');
    if (user) {
      console.log('Email:', user.email);
      console.log('Password stored:', user.password ? user.password.substring(0, 20) + '...' : 'null');
      console.log('Password length:', user.password?.length);
      
      const valid = await bcrypt.compare('Admin@1234', user.password);
      console.log('bcrypt compare result:', valid);
      
      // Also try the login flow manually
      console.log('Password matches Admin@1234:', valid);
    }
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err.message);
    mongoose.disconnect();
  });