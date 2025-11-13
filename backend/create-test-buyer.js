c:\Users\Hp\Documents\Capture d’écran 2025-09-29 153907.pngconst mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function createTestBuyer() {
  const connection = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sombango'
  });

  try {
    // Mot de passe simple pour les tests
    const plainPassword = 'buyer123';

    // Hacher le mot de passe avec bcrypt
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(plainPassword, saltRounds);

    // Insérer l'utilisateur acheteur test
    const [result] = await connection.execute(
      'INSERT INTO users (full_name, email, phone_number, password_hash, role_id) VALUES (?, ?, ?, ?, ?)',
      ['Test Buyer', 'buyer@example.com', '+2250708091013', hashedPassword, 3] // role_id 3 = buyer
    );

    const userId = result.insertId;
    console.log('✅ Utilisateur acheteur créé avec succès !');
    console.log('📧 Email: buyer@example.com');
    console.log('🔑 Mot de passe: buyer123');
    console.log('🆔 ID utilisateur:', userId);
    console.log('✅ Email déjà vérifié');

    // Générer un token JWT pour les tests
    const token = jwt.sign(
      { id: userId, email: 'buyer@example.com', role: 'buyer' },
      process.env.JWT_SECRET || 'your_jwt_secret_key',
      { expiresIn: '24h' }
    );

    console.log('🎫 Token JWT généré:', token);

    return { userId, token };

  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'acheteur:', error.message);
  } finally {
    await connection.end();
  }
}

createTestBuyer();