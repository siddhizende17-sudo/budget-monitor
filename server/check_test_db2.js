const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://budgetmonitorind_db_user:n1qxFWTGk9Psndjl@cluster0.zelgill.mongodb.net/test?retryWrites=true&w=majority')
  .then(async () => {
    console.log('Connected database name:', mongoose.connection.name);
    
    // Try to find users in the test database
    try {
      // Use explicit model definition for test DB
      const testUserSchema = new mongoose.Schema({
        name: String, email: String, password: String, role: String
      });
      const TestUser = mongoose.model('TestUser', testUserSchema, 'users'); // 'users' is the collection name
      
      const users = await TestUser.find({}).lean();
      console.log('Users in test DB users collection:', users.length);
      users.forEach(u => console.log(' -', u.email, u.role, u.name));
    } catch (e) {
      console.log('Error finding users:', e.message);
    }
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error connecting to test DB:', err.message);
    mongoose.disconnect();
  });