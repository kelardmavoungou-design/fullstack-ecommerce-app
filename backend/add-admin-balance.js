const pool = require('./config/database');

async function addAdminBalance() {
  console.log('💰 Ajout de 10,000 FCFA au portefeuille administrateur\n');
  
  try {
    // 1. Find the super admin user
    console.log('1️⃣ Recherche de l\'utilisateur administrateur...');
    const [admins] = await pool.query(`
      SELECT id, full_name, email, wallet_balance 
      FROM users 
      WHERE role_id = 3
      LIMIT 1
    `);
    
    if (admins.length === 0) {
      console.log('❌ Aucun administrateur trouvé dans la base de données.');
      await pool.end();
      process.exit(1);
    }
    
    const admin = admins[0];
    const currentBalance = parseFloat(admin.wallet_balance || 0);
    const amountToAdd = 10000; // 10,000 FCFA
    const newBalance = currentBalance + amountToAdd;
    
    console.log(`✅ Administrateur trouvé: ${admin.full_name} (${admin.email})`);
    console.log(`   Solde actuel: ${currentBalance.toFixed(2)} FCFA`);
    console.log(`   Montant à ajouter: ${amountToAdd.toFixed(2)} FCFA`);
    console.log(`   Nouveau solde: ${newBalance.toFixed(2)} FCFA\n`);
    
    // 2. Update the wallet balance
    console.log('2️⃣ Mise à jour du solde du portefeuille...');
    await pool.query(`
      UPDATE users 
      SET wallet_balance = ? 
      WHERE id = ?
    `, [newBalance, admin.id]);
    
    console.log('✅ Solde mis à jour avec succès!\n');
    
    // 3. Verify the update
    console.log('3️⃣ Vérification de la mise à jour...');
    const [verifyResult] = await pool.query(`
      SELECT wallet_balance 
      FROM users 
      WHERE id = ?
    `, [admin.id]);
    
    const verifiedBalance = parseFloat(verifyResult[0].wallet_balance);
    console.log(`✅ Solde vérifié: ${verifiedBalance.toFixed(2)} FCFA\n`);
    
    if (verifiedBalance === newBalance) {
      console.log('✅ Opération terminée avec succès!');
      console.log(`   L'administrateur dispose maintenant de ${verifiedBalance.toFixed(2)} FCFA dans son portefeuille.\n`);
    } else {
      console.log('⚠️  Attention: Le solde vérifié ne correspond pas au solde attendu.');
    }
    
  } catch (error) {
    console.error('\n❌ Erreur lors de l\'ajout du solde:', error.message);
    console.error('   Code d\'erreur:', error.code);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

// Execute the script
addAdminBalance();
