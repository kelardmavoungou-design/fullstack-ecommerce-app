const pool = require('./config/database');

async function checkAdminRole() {
  console.log('🔍 Vérification de la structure des rôles\n');
  
  try {
    // Check roles table
    console.log('1️⃣ Vérification de la table roles...');
    const [roles] = await pool.query('SELECT * FROM roles');
    console.log('Rôles disponibles:');
    roles.forEach(role => {
      console.log(`  - ID: ${role.id}, Nom: ${role.name}`);
    });
    console.log();
    
    // Check all users
    console.log('2️⃣ Vérification des utilisateurs...');
    const [users] = await pool.query(`
      SELECT id, full_name, email, role_id, wallet_balance 
      FROM users 
      ORDER BY id
    `);
    console.log('Utilisateurs trouvés:');
    users.forEach(user => {
      console.log(`  - ID: ${user.id}, Nom: ${user.full_name}, Email: ${user.email}, Role ID: ${user.role_id}, Balance: ${user.wallet_balance} FCFA`);
    });
    console.log();
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

checkAdminRole();
