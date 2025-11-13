const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

async function updateDeliveryPassword() {
  let connection;

  try {
    console.log('Updating delivery user password to 1234...');

    // Create database connection
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sombango',
      port: process.env.DB_PORT || 3306
    });

    console.log('✅ Connected to database');

    // Hash the new password "1234"
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash('1234', saltRounds);

    // Update the delivery user's password
    const [result] = await connection.execute(
      'UPDATE users SET password_hash = ? WHERE email = ?',
      [hashedPassword, 'delivery@test.com']
    );

    if (result.affectedRows > 0) {
      console.log('✅ Password updated successfully!');
      console.log('📋 New login credentials:');
      console.log('Email: delivery@test.com');
      console.log('Password: 1234');
    } else {
      console.log('❌ Delivery user not found');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

updateDeliveryPassword();