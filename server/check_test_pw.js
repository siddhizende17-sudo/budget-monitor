const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

mongoose.connect('mongodb+srv://budgetmonitorind_db_user:n1qxFWTGk9Psndjl@cluster0.zelgill.mongodb.net/test?retryWrites=true&w=majority')
  .then(async () => {
    const User = mongoose.model('User', new mongoose.Schema({
      name: String, email: String, password: String, role: String, departmentId: {type: mongoose.Schema.Types.ObjectId}
    }));
    
    const user = await User.findOne({email: 'admin@budgetmonitor.gov.in'});
    if (user) {
      console.log('Admin found in test DB');
      console.log('Password stored:', user.password ? user.password.substring(0, 30) + '...' : 'null');
      console.log('Password length:', user.password?.length);
      
      const valid = await bcrypt.compare('Admin@1234', user.password);
      console.log('bcrypt compare result:', valid);
      
      if (!valid) {
        // Update the password hash
        const newHash = bcrypt.hashSync('Admin@1234', 12);
        user.password = newHash;
        await user.save();
        console.log('Password hash updated successfully');
        
        // Verify again
        const newValid = await bcrypt.compare('Admin@1234', user.password);
        console.log('Verification after update:', newValid);
      }
    } else {
      console.log('Admin not found in test DB');
    }
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err.message);
    mongoose.disconnect();
  });