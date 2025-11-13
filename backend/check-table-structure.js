const mysql = require('mysql2/promise');
require('dotenv').config();

async function checkTableStructure() {
  let connection;

  try {
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'sombango',
      port: process.env.DB_PORT || 3306
    });

    console.log('🔗 Connecté à la base de données');

    // Vérifier si la table buyer_addresses existe
    const [tables] = await connection.execute("SHOW TABLES LIKE 'buyer_addresses'");
    
    if (tables.length === 0) {
      console.log('🔄 Table buyer_addresses n\'existe pas. Création en cours...');
      
      // Créer la table buyer_addresses
      const createTableSQL = `
        CREATE TABLE \`buyer_addresses\` (
          \`id\` INTEGER NOT NULL AUTO_INCREMENT,
          \`buyer_id\` INTEGER NOT NULL,
          \`full_name\` VARCHAR(100) NOT NULL,
          \`phone\` VARCHAR(20) NOT NULL,
          \`city\` VARCHAR(100) NOT NULL,
          \`district\` VARCHAR(100) NOT NULL,
          \`street_address\` VARCHAR(255) NOT NULL,
          \`additional_info\` TEXT NULL,
          \`is_default\` BOOLEAN NOT NULL DEFAULT false,
          \`created_at\` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
          INDEX \`buyer_id\`(\`buyer_id\`),
          INDEX \`city\`(\`city\`),
          INDEX \`is_default\`(\`is_default\`),
          PRIMARY KEY (\`id\`)
        ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
      `;
      
      await connection.execute(createTableSQL);
      
      // Ajouter la contrainte de clé étrangère
      const addForeignKeySQL = `
        ALTER TABLE \`buyer_addresses\` 
        ADD CONSTRAINT \`buyer_addresses_ibfk_1\` 
        FOREIGN KEY (\`buyer_id\`) REFERENCES \`users\`(\`id\`) 
        ON DELETE CASCADE ON UPDATE NO ACTION
      `;
      
      await connection.execute(addForeignKeySQL);
      
      console.log('✅ Table buyer_addresses créée avec succès !');
    } else {
      console.log('✅ Table buyer_addresses existe déjà');
    }

    // Vérifier la structure de la table buyer_addresses
    const [rows] = await connection.execute('DESCRIBE buyer_addresses');
    console.log('\n📋 Structure de la table buyer_addresses:');
    console.log('==========================================');
    rows.forEach(row => {
      console.log(`- ${row.Field}: ${row.Type} ${row.Null === 'NO' ? '(NOT NULL)' : '(NULL)'}`);
    });

    // Vérifier les tables du panier
    console.log('\n🔍 Vérification des tables du panier...');

    // Vérifier la table carts
    const [cartsTables] = await connection.execute("SHOW TABLES LIKE 'carts'");
    if (cartsTables.length === 0) {
      console.log('🔄 Table carts n\'existe pas. Création en cours...');

      const createCartsSQL = `
        CREATE TABLE \`carts\` (
          \`id\` INTEGER NOT NULL AUTO_INCREMENT,
          \`buyer_id\` INTEGER NOT NULL,
          \`created_at\` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
          \`updated_at\` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),
          INDEX \`buyer_id\`(\`buyer_id\`),
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`unique_buyer_cart\` (\`buyer_id\`)
        ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
      `;

      await connection.execute(createCartsSQL);

      // Ajouter la contrainte de clé étrangère
      const addCartsForeignKeySQL = `
        ALTER TABLE \`carts\`
        ADD CONSTRAINT \`carts_ibfk_1\`
        FOREIGN KEY (\`buyer_id\`) REFERENCES \`users\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
      `;

      await connection.execute(addCartsForeignKeySQL);
      console.log('✅ Table carts créée avec succès !');
    } else {
      console.log('✅ Table carts existe déjà');
    }

    // Vérifier la table cart_items
    const [cartItemsTables] = await connection.execute("SHOW TABLES LIKE 'cart_items'");
    if (cartItemsTables.length === 0) {
      console.log('🔄 Table cart_items n\'existe pas. Création en cours...');

      const createCartItemsSQL = `
        CREATE TABLE \`cart_items\` (
          \`id\` INTEGER NOT NULL AUTO_INCREMENT,
          \`cart_id\` INTEGER NOT NULL,
          \`product_id\` INTEGER NOT NULL,
          \`quantity\` INTEGER NOT NULL DEFAULT 1,
          \`created_at\` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
          \`updated_at\` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0) ON UPDATE CURRENT_TIMESTAMP(0),
          INDEX \`cart_id\`(\`cart_id\`),
          INDEX \`product_id\`(\`product_id\`),
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`unique_cart_product\` (\`cart_id\`, \`product_id\`)
        ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
      `;

      await connection.execute(createCartItemsSQL);

      // Ajouter les contraintes de clé étrangère
      const addCartItemsForeignKeySQL = `
        ALTER TABLE \`cart_items\`
        ADD CONSTRAINT \`cart_items_ibfk_1\`
        FOREIGN KEY (\`cart_id\`) REFERENCES \`carts\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION,
        ADD CONSTRAINT \`cart_items_ibfk_2\`
        FOREIGN KEY (\`product_id\`) REFERENCES \`products\`(\`id\`)
        ON DELETE CASCADE ON UPDATE NO ACTION
      `;

      await connection.execute(addCartItemsForeignKeySQL);
      console.log('✅ Table cart_items créée avec succès !');
    } else {
      console.log('✅ Table cart_items existe déjà');
    }

    // Afficher la structure des tables du panier
    const [cartsStructure] = await connection.execute('DESCRIBE carts');
    console.log('\n📋 Structure de la table carts:');
    console.log('==============================');
    cartsStructure.forEach(row => {
      console.log(`- ${row.Field}: ${row.Type} ${row.Null === 'NO' ? '(NOT NULL)' : '(NULL)'}`);
    });

    const [cartItemsStructure] = await connection.execute('DESCRIBE cart_items');
    console.log('\n📋 Structure de la table cart_items:');
    console.log('===================================');
    cartItemsStructure.forEach(row => {
      console.log(`- ${row.Field}: ${row.Type} ${row.Null === 'NO' ? '(NOT NULL)' : '(NULL)'}`);
    });

    // Nettoyer les doublons existants dans cart_items
    console.log('\n🧹 Nettoyage des doublons dans cart_items...');

    try {
      // Trouver et supprimer les doublons en gardant seulement l'entrée avec la plus grande quantité
      const [duplicates] = await connection.execute(`
        SELECT cart_id, product_id, GROUP_CONCAT(id ORDER BY quantity DESC) as ids,
               GROUP_CONCAT(quantity ORDER BY quantity DESC) as quantities,
               SUM(quantity) as total_quantity
        FROM cart_items
        GROUP BY cart_id, product_id
        HAVING COUNT(*) > 1
      `);

      if (duplicates.length > 0) {
        console.log(`🔄 ${duplicates.length} groupes de doublons trouvés. Nettoyage en cours...`);

        for (const duplicate of duplicates) {
          const ids = duplicate.ids.split(',').slice(1); // Garder le premier (avec la plus grande quantité)
          const quantities = duplicate.quantities.split(',');

          if (ids.length > 0) {
            // Supprimer les doublons
            await connection.execute(
              `DELETE FROM cart_items WHERE id IN (${ids.join(',')})`,
              []
            );

            console.log(`✅ Doublons supprimés pour cart_id=${duplicate.cart_id}, product_id=${duplicate.product_id}`);
          }
        }
      } else {
        console.log('✅ Aucun doublon trouvé dans cart_items');
      }
    } catch (error) {
      console.log('⚠️ Erreur lors du nettoyage des doublons:', error.message);
    }

    // Vérifier et ajouter la contrainte unique pour éviter les doublons
    console.log('\n🔧 Vérification des contraintes...');

    try {
      // Vérifier si la contrainte unique existe
      const [constraints] = await connection.execute(`
        SELECT CONSTRAINT_NAME, CONSTRAINT_TYPE
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_TYPE = 'UNIQUE'
      `, [process.env.DB_NAME || 'sombango', 'cart_items']);

      const uniqueConstraints = constraints.filter(c => c.CONSTRAINT_NAME.includes('unique_cart_product'));

      if (uniqueConstraints.length === 0) {
        console.log('🔄 Ajout de la contrainte unique pour éviter les doublons de produits...');

        // Ajouter la contrainte unique sur (cart_id, product_id)
        await connection.execute(`
          ALTER TABLE cart_items
          ADD CONSTRAINT unique_cart_product
          UNIQUE (cart_id, product_id)
        `);

        console.log('✅ Contrainte unique ajoutée avec succès !');
      } else {
        console.log('✅ Contrainte unique existe déjà');
      }
    } catch (error) {
      if (error.message.includes('Duplicate entry') || error.message.includes('Duplicata')) {
        console.log('ℹ️ Des doublons existent encore. Tentative de nettoyage plus poussé...');

        // Nettoyer plus agressivement
        await connection.execute(`
          DELETE t1 FROM cart_items t1
          INNER JOIN cart_items t2
          WHERE t1.id > t2.id
          AND t1.cart_id = t2.cart_id
          AND t1.product_id = t2.product_id
        `);

        // Mettre à jour les quantités restantes
        await connection.execute(`
          UPDATE cart_items
          SET quantity = (
            SELECT SUM(quantity)
            FROM cart_items ci
            WHERE ci.cart_id = cart_items.cart_id
            AND ci.product_id = cart_items.product_id
          )
        `);

        console.log('✅ Nettoyage agressif terminé');
      } else {
        console.log('⚠️ Erreur lors de la vérification des contraintes:', error.message);
      }
    }

  } catch (error) {
    console.error('❌ Erreur:', error);
  } finally {
    if (connection) {
      await connection.end();
      console.log('\n🔌 Connexion fermée');
    }
  }
}

checkTableStructure();