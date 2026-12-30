const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://budgetmonitorind_db_user:n1qxFWTGk9Psndjl@cluster0.zelgill.mongodb.net/test?retryWrites=true&w=majority')
  .then(async () => {
    console.log('Connected database name:', mongoose.connection.name);
    
    // List collections
    const collections = await mongoose.connection.db.getCollectionNames();
    console.log('Collections in test DB:');
    collections.forEach(c => console.log(' -', c));
    
    // Check users collection
    console.log('\nChecking users collection in test DB...');
    const User = mongoose.model('User', new mongoose.Schema({
      name: String, email: String, password: String, role: String, departmentId: {type: mongoose.Schema.Types.ObjectId}
    }));
    
    const users = await User.find({}).lean();
    console.log('Users count:', users.length);
    users.forEach(u => console.log(' -', u.email, u.role, u.name));
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err.message);
    console.log('Could not connect to test database - this may be expected');
    mongoose.disconnect();
  });