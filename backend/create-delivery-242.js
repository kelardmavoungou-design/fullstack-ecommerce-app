const bcrypt = require('bcryptjs');
const pool = require('./config/database');

async function createDeliveryUser242() {
  try {
    console.log('🚀 Création du compte livreur avec l\'indice 242...');

    const email = 'livreur242@sombango.com';
    const password = 'livreur242';
    const fullName = 'Livreur 242';
    const phoneNumber = '+225242000000';

    // Vérifier si l'utilisateur existe déjà
    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      console.log('⚠️  Le livreur avec l\'indice 242 existe déjà');
      const existingUser = existingUsers[0];
      console.log(`📧 Email: ${email}`);
      console.log(`🆔 ID utilisateur: ${existingUser.id}`);
      return;
    }

    // Hacher le mot de passe
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Obtenir l'ID du rôle delivery
    const [roles] = await pool.query('SELECT id FROM roles WHERE name = ?', ['delivery']);

    if (roles.length === 0) {
      console.log('❌ Rôle delivery non trouvé. Veuillez initialiser la base de données d\'abord.');
      return;
    }

    const roleId = roles[0].id;

    // Créer l'utilisateur livreur
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, phone_number, password_hash, role_id, is_verified, wallet_balance) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [fullName, email, phoneNumber, passwordHash, roleId, true, 0] // Solde initial à 0
    );

    const userId = result.insertId;

    console.log('✅ Compte livreur créé avec succès!');
    console.log(`📧 Email: ${email}`);
    console.log(`🔑 Mot de passe: ${password}`);
    console.log(`🆔 ID utilisateur: ${userId}`);
    console.log(`👤 Nom: ${fullName}`);
    console.log(`📱 Téléphone: ${phoneNumber}`);
    console.log(`🚚 Rôle: delivery`);
    console.log(`💰 Solde portefeuille: 0 F CFA`);
    console.log(`🔢 Indice: 242`);

    // Fermer la connexion
    await pool.end();
    console.log('🔌 Connexion à la base de données fermée');

  } catch (error) {
    console.error('❌ Erreur lors de la création du livreur 242:', error);
  }
}

createDeliveryUser242();
