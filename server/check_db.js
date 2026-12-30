const mongoose = require('mongoose');

mongoose.connect('mongodb+srv://budgetmonitorind_db_user:n1qxFWTGk9Psndjl@cluster0.zelgill.mongodb.net/budget-monitor?retryWrites=true&w=majority')
  .then(async () => {
    // The connection is already to budget-monitor database
    // List collections using a different method
    console.log('Connected database name:', mongoose.connection.name);
    
    // Try to find databases by listing something
    // Use listCollections instead
    const collections = await mongoose.connection.db.admin().listCollections({name: 'users'});
    console.log('Users collection info:', collections);
    
    // Try listing all collections
    const allCollections = await mongoose.connection.db.admin().listCollections();
    console.log('All collections:', allCollections.toArray());
    
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error:', err.message);
    mongoose.disconnect();
  });