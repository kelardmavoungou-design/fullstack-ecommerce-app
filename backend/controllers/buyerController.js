// Buyer addresses management
const pool = require('../config/database');

// Get Congo (République du Congo) cities and districts data
const congoLocations = {
  "Brazzaville": [
    "Bacongo", "Makelekele", "Moungali", "Ouenzé", "Poto-Poto", "Talangaï",
    "Djiri", "Kintélé", "Madibou", "Mfilou", "Nganga-Lingolo", "Ngoyo",
    "Plateau", "Tchimbamba", "Tié-Tié", "Voungou"
  ],
  "Pointe-Noire": [
    "Loandjili", "Tié-Tié", "Ngoyo", "Mvoumvou", "Voungou", "Tchimbamba",
    "Dimanche", "Côte Sauvage", "Port Autonome", "Aéroport", "Rond-Point",
    "Village", "Tchiamba-Nzassi", "Mvouti", "Djeno", "Conkouati"
  ],
  "Dolisie": [
    "Centre-ville", "Nzambi", "Moukondo", "Tchibamba", "Mvouti", "Kimbangou",
    "Nkayi", "Bouansa", "Madingou", "Mouyondzi", "Mossendjo", "Boko-Songho"
  ],
  "Nkayi": [
    "Centre", "Nzambi", "Moukondo", "Tchibamba", "Mvouti", "Kimbangou",
    "Bouansa", "Madingou", "Mouyondzi", "Mossendjo", "Boko-Songho"
  ],
  "Owando": [
    "Centre", "Kellé", "Makoua", "Mbomo", "Etoumbi", "Ewo", "Oyo",
    "Ollombo", "Okoyo", "Abala", "Bétou", "Impfondo"
  ],
  "Ouesso": [
    "Centre", "Sembé", "Souanké", "Pikounda", "Ntokou", "Bomassa",
    "Mbandza-Ndounga", "Mokéko", "Mongoumba", "Libongo", "Liranga"
  ],
  "Kinkala": [
    "Centre", "Boko-Songho", "Goma-Tsé-Tsé", "Kinkala", "Madingou",
    "Mouyondzi", "Mossendjo", "Bouansa", "Nzambi", "Tchibamba"
  ],
  "Madingou": [
    "Centre", "Mouyondzi", "Mossendjo", "Bouansa", "Kinkala", "Goma-Tsé-Tsé",
    "Boko-Songho", "Nzambi", "Tchibamba", "Mvouti"
  ],
  "Mossendjo": [
    "Centre", "Bouansa", "Madingou", "Mouyondzi", "Kinkala", "Goma-Tsé-Tsé",
    "Boko-Songho", "Nzambi", "Tchibamba", "Mvouti"
  ],
  "Kellé": [
    "Centre", "Makoua", "Mbomo", "Etoumbi", "Ewo", "Oyo", "Ollombo",
    "Okoyo", "Abala", "Bétou", "Impfondo", "Owando"
  ],
  "Makoua": [
    "Centre", "Kellé", "Mbomo", "Etoumbi", "Ewo", "Oyo", "Ollombo",
    "Okoyo", "Abala", "Bétou", "Impfondo", "Owando"
  ],
  "Mbomo": [
    "Centre", "Kellé", "Makoua", "Etoumbi", "Ewo", "Oyo", "Ollombo",
    "Okoyo", "Abala", "Bétou", "Impfondo", "Owando"
  ],
  "Kinshasa": [
    "Gombe", "Barumbu", "Lingwala", "Kasa-Vubu", "Plateau", "Lemba",
    "Ngiri-Ngiri", "Kimbanseke", "Ngaliema", "Selembao", "Bumbu", "Makala",
    "Kalamu", "Bandundu", "Matete", "Kintambo", "Masina", "Ndjili", "Mont-Ngafula"
  ],
  "Lubumbashi": [
    "Centre", "Kamalondo", "Lubumbashi", "Rwashi", "Annexe", "Kenya",
    "Katuba", "Kipushi", "Sakania", "Panda", "Ruashi", "Kampemba"
  ]
};

// Get all Congo cities
const getCongoCities = async (req, res) => {
  try {
    const cities = Object.keys(congoLocations);
    res.status(200).json({ cities });
  } catch (error) {
    console.error('Get Congo cities error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get districts for a specific city
const getCityDistricts = async (req, res) => {
  try {
    const { city } = req.params;

    if (!congoLocations[city]) {
      return res.status(404).json({ message: 'City not found' });
    }

    const districts = congoLocations[city];
    res.status(200).json({ districts });
  } catch (error) {
    console.error('Get city districts error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create buyer address
const createBuyerAddress = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const {
      full_name,
      phone,
      city,
      district,
      street_address,
      additional_info,
      is_default = false
    } = req.body;

    // Validate required fields
    if (!full_name || !city || !district || !street_address) {
      return res.status(400).json({
        message: 'Tous les champs sont requis: nom complet, ville, quartier, adresse'
      });
    }

    // Validate city exists
    if (!congoLocations[city]) {
      return res.status(400).json({ message: 'Ville non valide' });
    }

    // Validate district exists in the city
    if (!congoLocations[city].includes(district)) {
      return res.status(400).json({ message: 'Quartier non valide pour cette ville' });
    }

    // Vérifier si la table buyer_addresses existe, sinon la créer
    try {
      await pool.query('SELECT 1 FROM buyer_addresses LIMIT 1');
    } catch (tableError) {
      if (tableError.code === 'ER_NO_SUCH_TABLE') {
        console.log('🔄 Table buyer_addresses n\'existe pas. Création en cours...');

        // Créer la table buyer_addresses
        const createTableSQL = `
          CREATE TABLE \`buyer_addresses\` (
            \`id\` INTEGER NOT NULL AUTO_INCREMENT,
            \`buyer_id\` INTEGER NOT NULL,
            \`full_name\` VARCHAR(100) NOT NULL,
            \`phone\` VARCHAR(20) NULL,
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

        await pool.query(createTableSQL);

        // Ajouter la contrainte de clé étrangère
        const addForeignKeySQL = `
          ALTER TABLE \`buyer_addresses\`
          ADD CONSTRAINT \`buyer_addresses_ibfk_1\`
          FOREIGN KEY (\`buyer_id\`) REFERENCES \`users\`(\`id\`)
          ON DELETE CASCADE ON UPDATE NO ACTION
        `;

        await pool.query(addForeignKeySQL);

        console.log('✅ Table buyer_addresses créée avec succès !');
      } else {
        throw tableError;
      }
    }

    // Table exists, check if phone column allows NULL
    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_DEFAULT
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?
      `, [process.env.DB_NAME || 'sombango', 'buyer_addresses', 'phone']);

      if (columns.length > 0 && columns[0].IS_NULLABLE === 'NO') {
        console.log('🔄 Modification de la colonne phone pour permettre NULL...');
        await pool.query('ALTER TABLE buyer_addresses MODIFY COLUMN phone VARCHAR(20) NULL');
        console.log('✅ Colonne phone modifiée pour permettre NULL !');
      }
    } catch (alterError) {
      console.warn('⚠️ Impossible de modifier la colonne phone:', alterError.message);
    }

    // If this is set as default, remove default from other addresses
    if (is_default) {
      await pool.query(
        'UPDATE buyer_addresses SET is_default = 0 WHERE buyer_id = ?',
        [buyerId]
      );
    }

    // Insert new address
    const [result] = await pool.query(
      `INSERT INTO buyer_addresses (
        buyer_id, full_name, phone, city, district, street_address, additional_info, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [buyerId, full_name, phone || null, city, district, street_address, additional_info || '', is_default]
    );

    const addressId = result.insertId;

    // Get the created address
    const [addresses] = await pool.query(
      'SELECT * FROM buyer_addresses WHERE id = ? AND buyer_id = ?',
      [addressId, buyerId]
    );

    res.status(201).json({
      message: 'Adresse créée avec succès',
      address: addresses[0]
    });
  } catch (error) {
    console.error('Create buyer address error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la création de l\'adresse' });
  }
};

// Fonction utilitaire pour nettoyer les noms
const cleanName = (name) => {
  if (!name) return name;
  return name
    .replace(/0+$/, '') // Supprimer les zéros à la fin
    .replace(/[^\w\s\-àâäéèêëïîôöùûüÿçÀÂÄÉÈÊËÏÎÔÖÙÛÜŸÇ]/g, '') // Garder seulement les caractères valides
    .trim(); // Supprimer les espaces en début/fin
};

// Get buyer addresses
const getBuyerAddresses = async (req, res) => {
  try {
    const buyerId = req.user.id;

    const [addresses] = await pool.query(
      'SELECT * FROM buyer_addresses WHERE buyer_id = ? ORDER BY is_default DESC, created_at DESC',
      [buyerId]
    );

    // Nettoyer les noms de villes et quartiers
    const cleanedAddresses = addresses.map(address => ({
      ...address,
      city: cleanName(address.city),
      district: cleanName(address.district)
    }));

    res.status(200).json({ addresses: cleanedAddresses });
  } catch (error) {
    console.error('Get buyer addresses error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update buyer address
const updateBuyerAddress = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { addressId } = req.params;
    const {
      full_name,
      phone,
      city,
      district,
      street_address,
      additional_info,
      is_default
    } = req.body;

    // Check if address exists and belongs to buyer
    const [addresses] = await pool.query(
      'SELECT * FROM buyer_addresses WHERE id = ? AND buyer_id = ?',
      [addressId, buyerId]
    );

    if (addresses.length === 0) {
      return res.status(404).json({ message: 'Adresse non trouvée' });
    }

    // Validate city if provided
    if (city && !congoLocations[city]) {
      return res.status(400).json({ message: 'Ville non valide' });
    }

    // Validate district if provided
    if (city && district && !congoLocations[city].includes(district)) {
      return res.status(400).json({ message: 'Quartier non valide pour cette ville' });
    }

    // If this is set as default, remove default from other addresses
    if (is_default) {
      await pool.query(
        'UPDATE buyer_addresses SET is_default = 0 WHERE buyer_id = ? AND id != ?',
        [buyerId, addressId]
      );
    }

    // Build dynamic update query
    const updates = [];
    const params = [];

    if (full_name !== undefined) {
      updates.push('full_name = ?');
      params.push(full_name);
    }

    if (phone !== undefined) {
      updates.push('phone = ?');
      params.push(phone);
    }

    if (city !== undefined) {
      updates.push('city = ?');
      params.push(city);
    }

    if (district !== undefined) {
      updates.push('district = ?');
      params.push(district);
    }

    if (street_address !== undefined) {
      updates.push('street_address = ?');
      params.push(street_address);
    }

    if (additional_info !== undefined) {
      updates.push('additional_info = ?');
      params.push(additional_info);
    }

    if (is_default !== undefined) {
      updates.push('is_default = ?');
      params.push(is_default);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'Aucune donnée à mettre à jour' });
    }

    // Add address ID to params
    params.push(addressId);

    // Update address
    const query = `UPDATE buyer_addresses SET ${updates.join(', ')} WHERE id = ?`;
    await pool.query(query, params);

    // Get updated address
    const [updatedAddresses] = await pool.query(
      'SELECT * FROM buyer_addresses WHERE id = ? AND buyer_id = ?',
      [addressId, buyerId]
    );

    res.status(200).json({
      message: 'Adresse mise à jour avec succès',
      address: updatedAddresses[0]
    });
  } catch (error) {
    console.error('Update buyer address error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour' });
  }
};

// Delete buyer address
const deleteBuyerAddress = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { addressId } = req.params;

    // Check if address exists and belongs to buyer
    const [addresses] = await pool.query(
      'SELECT * FROM buyer_addresses WHERE id = ? AND buyer_id = ?',
      [addressId, buyerId]
    );

    if (addresses.length === 0) {
      return res.status(404).json({ message: 'Adresse non trouvée' });
    }

    // Delete address
    await pool.query('DELETE FROM buyer_addresses WHERE id = ?', [addressId]);

    res.status(200).json({ message: 'Adresse supprimée avec succès' });
  } catch (error) {
    console.error('Delete buyer address error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la suppression' });
  }
};

// Set default address
const setDefaultAddress = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { addressId } = req.params;

    // Check if address exists and belongs to buyer
    const [addresses] = await pool.query(
      'SELECT * FROM buyer_addresses WHERE id = ? AND buyer_id = ?',
      [addressId, buyerId]
    );

    if (addresses.length === 0) {
      return res.status(404).json({ message: 'Adresse non trouvée' });
    }

    // Remove default from all other addresses
    await pool.query(
      'UPDATE buyer_addresses SET is_default = 0 WHERE buyer_id = ?',
      [buyerId]
    );

    // Set this address as default
    await pool.query(
      'UPDATE buyer_addresses SET is_default = 1 WHERE id = ?',
      [addressId]
    );

    res.status(200).json({ message: 'Adresse par défaut mise à jour avec succès' });
  } catch (error) {
    console.error('Set default address error:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// Additional buyer controller functions that were referenced in routes
const getProducts = async (req, res) => {
  try {
    const { category, minPrice, maxPrice, page = 1, limit = 10, search } = req.query;
    const offset = (page - 1) * limit;

    // Build WHERE clause for filtering
    let whereClause = '';
    const params = [];

    // Add filters
    if (category) {
      whereClause += ' AND p.category = ?';
      params.push(category);
    }

    if (minPrice) {
      whereClause += ' AND p.price >= ?';
      params.push(parseFloat(minPrice));
    }

    if (maxPrice) {
      whereClause += ' AND p.price <= ?';
      params.push(parseFloat(maxPrice));
    }

    if (search) {
      whereClause += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    // Simple query to avoid memory issues - get basic product info first
    let query = `
      SELECT p.id, p.name, p.description, p.price, p.promotionalPrice, p.stock, p.category, p.image, p.variants, p.created_at,
             s.name as shop_name, s.logo as shop_logo,
             AVG(r.rating) as rating, COUNT(r.id) as reviews
      FROM products p
      JOIN shops s ON p.shop_id = s.id
      LEFT JOIN reviews r ON p.id = r.product_id
      WHERE p.stock > 0 AND s.is_active = 1
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `;

    params.push(parseInt(limit), offset);

    const [products] = await pool.query(query, params);

    // Parse variants and extract additional fields for each product
    products.forEach(product => {
      if (product.variants && typeof product.variants === 'string') {
        try {
          product.variants = JSON.parse(product.variants);
        } catch (e) {
          console.error('Error parsing product variants:', e);
          product.variants = {};
        }
      }

      // Extract additional fields from variants for backward compatibility
      const variantsData = product.variants || {};
      product.attributes = variantsData.attributes || [];
      product.sizes = variantsData.sizes || [];
      product.colors = variantsData.colors || [];
      product.brand = variantsData.brand || '';
      product.mainImage = variantsData.mainImage || product.image;
      product.images = variantsData.images || [product.image].filter(Boolean);
      product.isActive = variantsData.isActive !== false;

      // Extract promotional price - PRIORITÉ 1: champ direct, PRIORITÉ 2: variants
      if (product.promotionalPrice !== undefined && product.promotionalPrice !== null) {
        const promoPriceNum = parseFloat(product.promotionalPrice);
        const normalPriceNum = parseFloat(product.price);
        if (!isNaN(promoPriceNum) && promoPriceNum > 0 && promoPriceNum < normalPriceNum) {
          product.originalPrice = product.price;
          product.isOnSale = true;
        } else {
          product.promotionalPrice = undefined;
        }
      } else if (variantsData.promotionalPrice !== undefined && variantsData.promotionalPrice !== null) {
        const promoPriceNum = parseFloat(variantsData.promotionalPrice);
        const normalPriceNum = parseFloat(product.price);
        if (!isNaN(promoPriceNum) && promoPriceNum > 0 && promoPriceNum < normalPriceNum) {
          product.promotionalPrice = variantsData.promotionalPrice;
          product.originalPrice = variantsData.originalPrice || product.price;
          product.isOnSale = true;
        }
      }
    });

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM products p JOIN shops s ON p.shop_id = s.id WHERE p.stock > 0 AND s.is_active = 1';
    const countParams = [];

    if (category) {
      countQuery += ' AND p.category = ?';
      countParams.push(category);
    }

    if (minPrice) {
      countQuery += ' AND p.price >= ?';
      countParams.push(parseFloat(minPrice));
    }

    if (maxPrice) {
      countQuery += ' AND p.price <= ?';
      countParams.push(parseFloat(maxPrice));
    }

    if (search) {
      countQuery += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm);
    }

    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;

    res.status(200).json({
      products,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get products error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getProductById = async (req, res) => {
  try {
    const { productId } = req.params;

    const [products] = await pool.query(`
      SELECT p.*, s.name as shop_name, s.logo as shop_logo, s.description as shop_description,
             AVG(r.rating) as rating, COUNT(r.id) as reviews_count
      FROM products p
      JOIN shops s ON p.shop_id = s.id
      LEFT JOIN reviews r ON p.id = r.product_id
      WHERE p.id = ? AND p.stock > 0 AND s.is_active = 1
      GROUP BY p.id
    `, [productId]);

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = products[0];

    // Parse variants if it's a JSON string
    if (product.variants && typeof product.variants === 'string') {
      try {
        product.variants = JSON.parse(product.variants);
      } catch (e) {
        console.error('Error parsing product variants:', e);
        product.variants = {};
      }
    }

    // Extract additional fields from variants for backward compatibility
    const variantsData = product.variants || {};
    product.attributes = variantsData.attributes || [];
    product.sizes = variantsData.sizes || [];
    product.colors = variantsData.colors || [];
    product.brand = variantsData.brand || '';
    product.mainImage = variantsData.mainImage || product.image;
    product.images = variantsData.images || [product.image].filter(Boolean);
    product.isActive = variantsData.isActive !== false;

    res.status(200).json({ product });
  } catch (error) {
    console.error('Get product by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Cart functions (simplified versions)
const getCart = async (req, res) => {
  try {
    const buyerId = req.user.id;

    // Get cart ID first
    const [carts] = await pool.query(
      'SELECT id FROM carts WHERE buyer_id = ?',
      [buyerId]
    ).catch(err => {
      console.error('Cart query error:', err);
      return [[]]; // Return empty array on error
    });

    if (carts.length === 0) {
      return res.status(200).json({
        cartId: null,
        items: [],
        total: 0,
        itemCount: 0
      });
    }

    const cartId = carts[0].id;

    // ✅ Utiliser le prix stocké dans cart_items (promotionnel si applicable), sinon le prix du produit
    // Essayer avec ci.price, sinon fallback sur p.price
    let cartItemsRaw;
    try {
      const [result] = await pool.query(`
        SELECT ci.id, ci.product_id, ci.quantity, p.name, 
               COALESCE(ci.price, p.price) as price, 
               p.image, p.stock, p.variants,
               s.name as shop_name,
               (ci.quantity * COALESCE(ci.price, p.price)) as itemTotal
        FROM cart_items ci
        JOIN carts c ON ci.cart_id = c.id
        JOIN products p ON ci.product_id = p.id
        JOIN shops s ON p.shop_id = s.id
        WHERE c.buyer_id = ?
        ORDER BY ci.id
      `, [buyerId]);
      cartItemsRaw = result;
    } catch (err) {
      // Si la colonne price n'existe pas dans cart_items, utiliser le prix du produit
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('price')) {
        console.log('⚠️ Colonne price manquante dans cart_items, utilisation du prix du produit avec vérification variants');
        const [result] = await pool.query(`
          SELECT ci.id, ci.product_id, ci.quantity, p.name, p.price, p.image, p.stock, p.variants,
                 s.name as shop_name,
                 (ci.quantity * p.price) as itemTotal
          FROM cart_items ci
          JOIN carts c ON ci.cart_id = c.id
          JOIN products p ON ci.product_id = p.id
          JOIN shops s ON p.shop_id = s.id
          WHERE c.buyer_id = ?
          ORDER BY ci.id
        `, [buyerId]);
        cartItemsRaw = result;
      } else {
        console.error('Cart items query error:', err);
        cartItemsRaw = [];
      }
    }

    // Regrouper les produits identiques et déterminer le prix (promotionnel si applicable)
    const cartItemsMap = new Map();
    cartItemsRaw.forEach(item => {
      const productId = item.product_id;
      
      // ✅ Déterminer le prix à utiliser
      let finalPrice = parseFloat(item.price); // Prix depuis la requête SQL (ci.price ou p.price)
      
      // Si le prix n'a pas été stocké dans cart_items (pas de colonne price), vérifier variants
      // Note: si COALESCE a retourné p.price, vérifier quand même variants pour prix promotionnel
      if (item.variants) {
        try {
          const variants = typeof item.variants === 'string' ? JSON.parse(item.variants) : item.variants;
          if (variants && variants.promotionalPrice) {
            const promoPrice = parseFloat(variants.promotionalPrice);
            const normalPrice = parseFloat(item.price);
            // Utiliser le prix promotionnel seulement s'il est valide et inférieur au prix normal
            if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
              finalPrice = promoPrice;
              console.log(`💰 Utilisation du prix promotionnel dans getCart: ${promoPrice} (au lieu de ${normalPrice})`);
            }
          }
        } catch (e) {
          console.warn('Erreur parsing variants pour prix promotionnel dans getCart:', e);
        }
      }
      
      if (cartItemsMap.has(productId)) {
        // Fusionner les quantités si le même produit apparaît plusieurs fois
        const existing = cartItemsMap.get(productId);
        existing.quantity += item.quantity;
        existing.price = finalPrice; // Utiliser le prix déterminé (promotionnel si applicable)
        existing.itemTotal = existing.quantity * finalPrice;
      } else {
        cartItemsMap.set(productId, {
          id: item.id,
          product_id: item.product_id,
          quantity: item.quantity,
          name: item.name,
          price: finalPrice,
          image: item.image,
          stock: item.stock,
          shop_name: item.shop_name,
          itemTotal: item.quantity * finalPrice
        });
      }
    });

    const cartItems = Array.from(cartItemsMap.values());

    // Calculate totals
    const total = cartItems.reduce((sum, item) => sum + parseFloat(item.itemTotal || 0), 0);
    const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

    res.status(200).json({
      cartId,
      items: cartItems,
      total,
      itemCount
    });
  } catch (error) {
    console.error('Get cart error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sql: error.sql,
      sqlMessage: error.sqlMessage
    });
    res.status(500).json({ message: 'Server error' });
  }
};

const addToCart = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { productId, quantity = 1 } = req.body;

    if (!productId || quantity < 1) {
      return res.status(400).json({ message: 'Product ID and valid quantity are required' });
    }

    // Check if product exists and has enough stock
    const [products] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND stock >= ?',
      [productId, quantity]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found or insufficient stock' });
    }

    // Get or create cart for buyer
    let [carts] = await pool.query(
      'SELECT id FROM carts WHERE buyer_id = ?',
      [buyerId]
    );

    let cartId;
    if (carts.length === 0) {
      // Create new cart
      const [cartResult] = await pool.query(
        'INSERT INTO carts (buyer_id) VALUES (?)',
        [buyerId]
      );
      cartId = cartResult.insertId;
    } else {
      cartId = carts[0].id;
    }

    // Check current quantity in cart for this product
    const [existingCartItems] = await pool.query(
      'SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ?',
      [cartId, productId]
    );

    const currentQuantityInCart = existingCartItems.length > 0 ? existingCartItems[0].quantity : 0;
    const newTotalQuantity = currentQuantityInCart + quantity;

    // Check if total quantity exceeds stock
    if (newTotalQuantity > products[0].stock) {
      const maxCanAdd = products[0].stock - currentQuantityInCart;
      if (maxCanAdd <= 0) {
        return res.status(400).json({ 
          message: `Stock limité. Vous avez déjà ${currentQuantityInCart} unité(s) dans le panier. Maximum ${products[0].stock} unité(s) disponible(s).` 
        });
      }
      // Limit quantity to stock available
      const finalQuantity = products[0].stock;
      // ✅ Déterminer le prix à utiliser avant l'insertion
      let priceToUseForLimit = products[0].price;
      if (products[0].variants) {
        try {
          const variants = typeof products[0].variants === 'string' 
            ? JSON.parse(products[0].variants) 
            : products[0].variants;
          if (variants && variants.promotionalPrice) {
            const promoPrice = parseFloat(variants.promotionalPrice);
            const normalPrice = parseFloat(products[0].price);
            if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
              priceToUseForLimit = promoPrice;
            }
          }
        } catch (e) {
          console.warn('Erreur parsing variants pour prix promotionnel:', e);
        }
      }

      if (existingCartItems.length > 0) {
        // Update existing cart item - essayer avec price, sinon sans
        try {
          await pool.query(
            'UPDATE cart_items SET quantity = ?, price = ? WHERE cart_id = ? AND product_id = ?',
            [finalQuantity, priceToUseForLimit, cartId, productId]
          );
        } catch (err) {
          // Si la colonne price n'existe pas, utiliser sans
          if (err.code === 'ER_BAD_FIELD_ERROR') {
            await pool.query(
              'UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?',
              [finalQuantity, cartId, productId]
            );
          } else {
            throw err;
          }
        }
      } else {
        // Insert new cart item with limited quantity - essayer avec price, sinon sans
        try {
          await pool.query(
            'INSERT INTO cart_items (cart_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
            [cartId, productId, finalQuantity, priceToUseForLimit]
          );
        } catch (err) {
          // Si la colonne price n'existe pas, utiliser sans
          if (err.code === 'ER_BAD_FIELD_ERROR') {
            await pool.query(
              'INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)',
              [cartId, productId, finalQuantity]
            );
          } else {
            throw err;
          }
        }
      }
      
      return res.status(200).json({ 
        message: `Quantité ajustée à ${finalQuantity} unité(s) (stock limité)` 
      });
    }

    // ✅ Déterminer le prix à utiliser : promotionnel si disponible, sinon prix normal
    let priceToUse = products[0].price; // Prix par défaut
    
    // Vérifier s'il y a un prix promotionnel dans variants
    if (products[0].variants) {
      try {
        const variants = typeof products[0].variants === 'string' 
          ? JSON.parse(products[0].variants) 
          : products[0].variants;
        
        if (variants && variants.promotionalPrice) {
          const promoPrice = parseFloat(variants.promotionalPrice);
          const normalPrice = parseFloat(products[0].price);
          
          // Utiliser le prix promotionnel seulement s'il est valide et inférieur au prix normal
          if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
            priceToUse = promoPrice;
            console.log(`💰 Utilisation du prix promotionnel: ${promoPrice} (au lieu de ${normalPrice})`);
          }
        }
      } catch (e) {
        console.warn('Erreur parsing variants pour prix promotionnel:', e);
        // Continuer avec le prix normal en cas d'erreur
      }
    }

    // Add or update cart item avec le prix approprié
    // Essayer avec la colonne price, sinon utiliser sans
    try {
      await pool.query(`
        INSERT INTO cart_items (cart_id, product_id, quantity, price)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE quantity = quantity + ?, price = ?
      `, [cartId, productId, quantity, priceToUse, quantity, priceToUse]);
    } catch (err) {
      // Si la colonne price n'existe pas, créer la colonne et réessayer
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('price')) {
        console.log('🔄 Colonne price manquante dans cart_items, création en cours...');
        try {
          await pool.query('ALTER TABLE cart_items ADD COLUMN price DECIMAL(10,2) NULL');
          console.log('✅ Colonne price ajoutée à cart_items');
          // Réessayer l'insertion
          await pool.query(`
            INSERT INTO cart_items (cart_id, product_id, quantity, price)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE quantity = quantity + ?, price = ?
          `, [cartId, productId, quantity, priceToUse, quantity, priceToUse]);
        } catch (alterErr) {
          console.warn('⚠️ Impossible d\'ajouter la colonne price:', alterErr.message);
          // Fallback : utiliser sans price
          await pool.query(`
            INSERT INTO cart_items (cart_id, product_id, quantity)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE quantity = quantity + ?
          `, [cartId, productId, quantity, quantity]);
        }
      } else {
        throw err;
      }
    }

    res.status(200).json({ message: 'Item added to cart successfully' });
  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update cart item quantity
const updateCartItem = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { itemId } = req.params;
    const { quantity } = req.body;

    console.log('🔄 Update cart item request:', { buyerId, itemId, quantity });

    if (!quantity || quantity < 1) {
      console.log('❌ Invalid quantity:', quantity);
      return res.status(400).json({ message: 'Quantity must be at least 1' });
    }

    // Check if cart item exists and belongs to buyer
    const [cartItems] = await pool.query(`
      SELECT ci.*, p.stock, p.name as product_name
      FROM cart_items ci
      JOIN carts c ON ci.cart_id = c.id
      JOIN products p ON ci.product_id = p.id
      WHERE ci.id = ? AND c.buyer_id = ?
    `, [itemId, buyerId]);

    console.log('📋 Cart items found:', cartItems.length);

    if (cartItems.length === 0) {
      console.log('❌ Cart item not found for buyer:', { itemId, buyerId });
      return res.status(404).json({ message: 'Cart item not found' });
    }

    const cartItem = cartItems[0];
    console.log('✅ Cart item found:', { id: cartItem.id, product: cartItem.product_name, currentQty: cartItem.quantity, requestedQty: quantity });

    // Check stock availability
    if (quantity > cartItem.stock) {
      console.log('❌ Insufficient stock:', { requested: quantity, available: cartItem.stock });
      return res.status(400).json({
        message: `Not enough stock available. Only ${cartItem.stock} items available.`
      });
    }

    // Update quantity
    const [updateResult] = await pool.query(
      'UPDATE cart_items SET quantity = ? WHERE id = ?',
      [quantity, itemId]
    );

    console.log('✅ Cart item updated:', { itemId, newQuantity: quantity, affectedRows: updateResult.affectedRows });

    res.status(200).json({ message: 'Cart item updated successfully' });
  } catch (error) {
    console.error('Update cart item error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sql: error.sql,
      sqlMessage: error.sqlMessage
    });
    res.status(500).json({ message: 'Server error' });
  }
};

const removeFromCart = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { itemId } = req.params;

    // Check if cart item exists and belongs to buyer
    const [cartItems] = await pool.query(`
      SELECT ci.id
      FROM cart_items ci
      JOIN carts c ON ci.cart_id = c.id
      WHERE ci.id = ? AND c.buyer_id = ?
    `, [itemId, buyerId]);

    if (cartItems.length === 0) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    // Remove item from cart
    await pool.query('DELETE FROM cart_items WHERE id = ?', [itemId]);

    res.status(200).json({ message: 'Item removed from cart successfully' });
  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const clearCart = async (req, res) => {
  try {
    const buyerId = req.user.id;

    // Get user's cart
    const [carts] = await pool.query(
      'SELECT id FROM carts WHERE buyer_id = ?',
      [buyerId]
    );

    if (carts.length === 0) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const cartId = carts[0].id;

    // Clear all cart items
    await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

    res.status(200).json({ message: 'Cart cleared successfully' });
  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getCartSummary = async (req, res) => {
  try {
    const buyerId = req.user.id;

    // Get user's cart with items
    const [cartItems] = await pool.query(`
      SELECT ci.*, p.name, p.price, p.stock
      FROM cart_items ci
      JOIN carts c ON ci.cart_id = c.id
      JOIN products p ON ci.product_id = p.id
      WHERE c.buyer_id = ?
    `, [buyerId]);

    // Calculate totals
    const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cartItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
    const shipping = subtotal > 50000 ? 0 : 2000; // Free shipping over 50,000 F CFA
    const tax = subtotal * 0.18; // 18% tax
    const total = subtotal + shipping + tax;

    res.status(200).json({
      summary: {
        totalItems,
        subtotal,
        shipping,
        tax,
        total
      }
    });
  } catch (error) {
    console.error('Get cart summary error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const validateCart = async (req, res) => {
  try {
    const buyerId = req.user.id;

    // Get user's cart with items
    const [cartItems] = await pool.query(`
      SELECT ci.*, p.name, p.price, p.stock
      FROM cart_items ci
      JOIN carts c ON ci.cart_id = c.id
      JOIN products p ON ci.product_id = p.id
      WHERE c.buyer_id = ?
    `, [buyerId]);

    if (cartItems.length === 0) {
      return res.status(200).json({ 
        valid: false, 
        issues: ['Votre panier est vide'] 
      });
    }

    const issues = [];

    // Check stock availability for each item
    for (const item of cartItems) {
      if (item.quantity > item.stock) {
        issues.push(`${item.name}: Stock insuffisant (${item.stock} disponible, ${item.quantity} demandé)`);
      }
      if (item.stock <= 0) {
        issues.push(`${item.name}: Produit en rupture de stock`);
      }
    }

    res.status(200).json({
      valid: issues.length === 0,
      issues: issues.length > 0 ? issues : undefined
    });
  } catch (error) {
    console.error('Validate cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const syncCart = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { items } = req.body;

    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ message: 'Items array is required' });
    }

    // Get or create user's cart
    let [carts] = await pool.query(
      'SELECT id FROM carts WHERE buyer_id = ?',
      [buyerId]
    );

    let cartId;
    if (carts.length === 0) {
      // Create new cart
      const [cartResult] = await pool.query(
        'INSERT INTO carts (buyer_id) VALUES (?)',
        [buyerId]
      );
      cartId = cartResult.insertId;
    } else {
      cartId = carts[0].id;
    }

    // Clear existing cart items
    await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);

    // Add items from local cart
    for (const item of items) {
      if (item.productId && item.quantity > 0) {
        // Check if product exists and has stock
        const [products] = await pool.query(
          'SELECT * FROM products WHERE id = ? AND stock >= ?',
          [item.productId, item.quantity]
        );

        if (products.length > 0) {
          await pool.query(
            'INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)',
            [cartId, item.productId, item.quantity]
          );
        }
      }
    }

    // Get synced items
    const [syncedItems] = await pool.query(`
      SELECT ci.*, p.name, p.price, p.image, s.name as shop_name
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      WHERE ci.cart_id = ?
    `, [cartId]);

    res.status(200).json({
      message: 'Cart synced successfully',
      syncedItems
    });
  } catch (error) {
    console.error('Sync cart error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Order functions
const createOrder = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { cartId, paymentMethod, shippingAddress, deliveryCommission } = req.body;

    console.log('Creating order:', { buyerId, cartId, paymentMethod, shippingAddress, deliveryCommission });

    // Validate required fields
    if (!cartId || !paymentMethod || !shippingAddress) {
      return res.status(400).json({
        message: 'Cart ID, payment method, and shipping address are required'
      });
    }

    // Validate payment method
    const validPaymentMethods = ['mobile_money', 'cash_on_delivery', 'airtel_money', 'stripe'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({
        message: 'Invalid payment method'
      });
    }

    // Get cart with items including stock
    // ✅ Utiliser le prix stocké dans cart_items (promotionnel si applicable), sinon le prix du produit
    let cartItemsRaw;
    try {
      const [result] = await pool.query(`
        SELECT ci.*, p.name, p.price, p.shop_id, p.stock, p.variants, s.name as shop_name, s.address as shop_address,
               COALESCE(ci.price, p.price) as price_from_db
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.id
        JOIN shops s ON p.shop_id = s.id
        WHERE ci.cart_id = ?
      `, [cartId]);
      cartItemsRaw = result;
    } catch (err) {
      // Si la colonne price n'existe pas dans cart_items, utiliser le prix du produit
      if (err.code === 'ER_BAD_FIELD_ERROR' && err.message.includes('price')) {
        console.log('⚠️ Colonne price manquante dans cart_items, utilisation du prix du produit avec vérification variants');
        const [result] = await pool.query(`
          SELECT ci.*, p.name, p.price, p.shop_id, p.stock, p.variants, s.name as shop_name, s.address as shop_address,
                 p.price as price_from_db
          FROM cart_items ci
          JOIN products p ON ci.product_id = p.id
          JOIN shops s ON p.shop_id = s.id
          WHERE ci.cart_id = ?
        `, [cartId]);
        cartItemsRaw = result;
      } else {
        throw err;
      }
    }

    if (cartItemsRaw.length === 0) {
      return res.status(404).json({ message: 'Cart is empty' });
    }

    // ✅ Déterminer le prix final pour chaque item (promotionnel si applicable)
    const cartItems = cartItemsRaw.map(item => {
      let finalPrice = parseFloat(item.price_from_db || item.price); // Prix depuis la requête SQL (ci.price ou p.price)
      
      // Si le prix n'a pas été stocké dans cart_items (pas de colonne price), vérifier variants
      // Note: si COALESCE a retourné p.price, vérifier quand même variants pour prix promotionnel
      if (item.variants) {
        try {
          const variants = typeof item.variants === 'string' ? JSON.parse(item.variants) : item.variants;
          if (variants && variants.promotionalPrice) {
            const promoPrice = parseFloat(variants.promotionalPrice);
            const normalPrice = parseFloat(item.price_from_db || item.price);
            // Utiliser le prix promotionnel seulement s'il est valide et inférieur au prix normal
            if (!isNaN(promoPrice) && promoPrice > 0 && promoPrice < normalPrice) {
              finalPrice = promoPrice;
              console.log(`💰 Utilisation du prix promotionnel dans createOrder: ${promoPrice} (au lieu de ${normalPrice}) pour produit ${item.product_id}`);
            }
          }
        } catch (e) {
          console.warn('Erreur parsing variants pour prix promotionnel dans createOrder:', e);
        }
      }
      
      return {
        ...item,
        price: finalPrice // Utiliser le prix final (promotionnel si applicable)
      };
    });

    // ✅ Vérifier et décrémenter le stock pour chaque produit
    // Fonction pour obtenir le stock réel d'un produit
    const getProductStock = (product) => {
      // Priorité 1: Stock direct dans la table products
      if (product.stock !== undefined && product.stock !== null) {
        return parseInt(product.stock) || 0;
      }
      // Priorité 2: Stock dans variants (JSON)
      if (product.variants) {
        try {
          const variants = typeof product.variants === 'string' ? JSON.parse(product.variants) : product.variants;
          if (variants && typeof variants.stock === 'number') {
            return variants.stock;
          }
        } catch (e) {
          console.warn('Erreur parsing variants:', e);
        }
      }
      return 0;
    };

    // Vérifier le stock disponible pour tous les produits
    const stockIssues = [];
    for (const item of cartItems) {
      const currentStock = getProductStock(item);
      if (currentStock < item.quantity) {
        stockIssues.push({
          productId: item.product_id,
          productName: item.name,
          requested: item.quantity,
          available: currentStock
        });
      }
    }

    if (stockIssues.length > 0) {
      const issuesText = stockIssues.map(issue => 
        `${issue.productName}: ${issue.requested} demandé(s), ${issue.available} disponible(s)`
      ).join('; ');
      return res.status(400).json({
        message: 'Stock insuffisant pour certains produits',
        issues: stockIssues,
        details: issuesText
      });
    }

    // ✅ NOUVEAU: Détecter si la commande contient plusieurs boutiques
    const uniqueShops = [...new Set(cartItems.map(item => item.shop_id))];
    const isMultiShopOrder = uniqueShops.length > 1;
    
    console.log(`📦 Commande ${isMultiShopOrder ? 'MULTI-BOUTIQUES' : 'mono-boutique'} avec ${uniqueShops.length} boutique(s)`);

    // Calculate total including delivery commission
    const subtotal = cartItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
    const deliveryFee = deliveryCommission ? parseFloat(deliveryCommission) : 0;
    const total = subtotal + deliveryFee;
    
    console.log('Order calculation:', { 
      subtotal, 
      deliveryFee, 
      total,
      deliveryCommission,
      shops: uniqueShops.length
    });

    // Ensure orders table has delivery_commission column
    try {
      await pool.query('SELECT delivery_commission FROM orders LIMIT 1');
    } catch (fieldError) {
      if (fieldError.code === 'ER_BAD_FIELD_ERROR') {
        console.log('🔄 Ajout de la colonne delivery_commission à la table orders...');
        try {
          await pool.query('ALTER TABLE orders ADD COLUMN delivery_commission DECIMAL(10,2) NOT NULL DEFAULT 0');
          console.log('✅ Colonne delivery_commission ajoutée');
        } catch (alterError) {
          console.warn('⚠️ Impossible d\'ajouter la colonne delivery_commission:', alterError.message);
        }
      }
    }

    // Ensure shop_id column allows NULL for multi-shop orders
    try {
      await pool.query('ALTER TABLE orders MODIFY COLUMN shop_id INT NULL');
      console.log('✅ Table orders: shop_id peut maintenant être NULL pour les commandes multi-boutiques');
    } catch (alterError) {
      // La colonne accepte déjà NULL ou l'erreur n'est pas critique
      console.log('ℹ️ shop_id column modification skipped (may already allow NULL)');
    }

    // Generate delivery code for cash on delivery orders
    const otpGenerator = require('otp-generator');
    const deliveryCode = paymentMethod === 'cash_on_delivery' 
      ? otpGenerator.generate(6, { upperCase: false, specialChars: false, digits: true, lowerCaseAlphabets: true, upperCaseAlphabets: false })
      : null;

    // ✅ NOUVEAU: Une seule commande pour tous les produits (mono ou multi-boutiques)
    // Pour multi-boutiques: shop_id = NULL
    // Pour mono-boutique: shop_id = ID de la boutique unique
    const orderShopId = isMultiShopOrder ? null : cartItems[0].shop_id;
    
    // Utiliser une transaction pour garantir la cohérence des données
    await pool.query('START TRANSACTION');
    
    let orderId;
    try {
      // Créer la commande
      const [orderResult] = await pool.query(`
        INSERT INTO orders (buyer_id, shop_id, total, payment_method, shipping_address, status, delivery_code, delivery_commission)
        VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)
      `, [buyerId, orderShopId, total, paymentMethod, shippingAddress, deliveryCode, deliveryFee]);

      orderId = orderResult.insertId;
      
      console.log(`✅ Commande ${isMultiShopOrder ? 'MULTI-BOUTIQUES' : 'mono-boutique'} créée (ID: ${orderId}, Total: ${total}, Boutiques: ${uniqueShops.length})${deliveryCode ? `, Code: ${deliveryCode}` : ''}`);

      // Créer les order items et décrémenter le stock
      for (const item of cartItems) {
        // Créer l'order item
        await pool.query(`
          INSERT INTO order_items (order_id, product_id, quantity, price)
          VALUES (?, ?, ?, ?)
        `, [orderId, item.product_id, item.quantity, item.price]);

        // Récupérer le stock actuel depuis la DB (pour éviter les problèmes de concurrence)
        const [productRows] = await pool.query(`
          SELECT stock, variants FROM products WHERE id = ?
        `, [item.product_id]);
        
        const product = productRows[0];
        const currentStock = getProductStock(product);
        const newStock = Math.max(0, currentStock - item.quantity);

        // Mettre à jour le stock dans la colonne stock de products
        await pool.query(`
          UPDATE products 
          SET stock = ?
          WHERE id = ?
        `, [newStock, item.product_id]);

        // Mettre à jour aussi dans variants si nécessaire
        if (product.variants) {
          try {
            const variants = typeof product.variants === 'string' ? JSON.parse(product.variants) : product.variants;
            if (variants && typeof variants.stock === 'number') {
              variants.stock = newStock;
              // Mettre à jour le champ variants avec le nouveau stock
              await pool.query(`
                UPDATE products 
                SET variants = ?
                WHERE id = ?
              `, [JSON.stringify(variants), item.product_id]);
            }
          } catch (e) {
            console.warn('Erreur mise à jour variants stock:', e);
          }
        }

        console.log(`📦 Produit ${item.product_id} (${item.name}): Stock ${currentStock} → ${newStock} (quantité commandée: ${item.quantity})`);
      }
      
      // Vider le panier
      await pool.query('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
      
      // Valider la transaction
      await pool.query('COMMIT');
      
      console.log(`✅ ${cartItems.length} article(s) ajouté(s) à la commande ${orderId}`);
      console.log(`✅ Stock décrémenté pour ${cartItems.length} produit(s)`);
      console.log(`✅ Panier vidé`);
      
    } catch (error) {
      // En cas d'erreur, annuler la transaction
      await pool.query('ROLLBACK');
      console.error('❌ Erreur lors de la création de la commande:', error);
      throw error;
    }
    
    const orderIds = [orderId];

    // ✅ NOUVEAU: Notifier les administrateurs et TOUS les vendeurs impliqués
    try {
      const [buyerInfo] = await pool.query('SELECT full_name FROM users WHERE id = ?', [buyerId]);
      const buyerName = buyerInfo[0]?.full_name || 'Acheteur inconnu';
      
      const { notifyAdminsNewOrder, notifySellerNewOrder } = require('../services/websocketService');
      
      // Préparer le nom des boutiques pour l'admin - avec les vrais noms
      let shopNames = '';
      if (isMultiShopOrder) {
        // Récupérer les noms de toutes les boutiques impliquées
        const shopNamesArray = [...new Set(cartItems.map(item => item.shop_name))];
        if (shopNamesArray.length > 1) {
          // Joindre avec des virgules et "et" pour la dernière
          const lastShop = shopNamesArray.pop();
          shopNames = shopNamesArray.join(', ') + ' et ' + lastShop;
        } else {
          shopNames = shopNamesArray[0];
        }
      } else {
        shopNames = cartItems[0].shop_name;
      }
      
      // Notifier les administrateurs (une seule commande)
      notifyAdminsNewOrder({
        orderId: orderId,
        buyerName: buyerName,
        shopName: shopNames,
        subtotal: subtotal,
        deliveryCommission: deliveryFee,
        total: total,
        paymentMethod: paymentMethod,
        isMultiShop: isMultiShopOrder,
        shopCount: uniqueShops.length,
        timestamp: new Date().toISOString()
      });
      
      // ✅ NOUVEAU: Notifier TOUS les vendeurs impliqués dans la commande
      console.log(`📬 Envoi des notifications aux ${uniqueShops.length} vendeur(s)...`);
      
      for (const shopId of uniqueShops) {
        // Récupérer l'ID du vendeur propriétaire de la boutique
        const [shopInfo] = await pool.query('SELECT seller_id, name FROM shops WHERE id = ?', [shopId]);
        const sellerId = shopInfo[0]?.seller_id;
        const shopName = shopInfo[0]?.name;
        
        if (sellerId) {
          // ✅ Filtrer UNIQUEMENT les items qui appartiennent à CETTE boutique
          const shopItems = cartItems.filter(item => item.shop_id === shopId);
          const shopSubtotal = shopItems.reduce((sum, item) => sum + (item.quantity * parseFloat(item.price)), 0);
          const shopDeliveryFee = isMultiShopOrder ? deliveryFee / uniqueShops.length : deliveryFee;
          
          // ✅ LOG DÉTAILLÉ: Confirmer que seuls les produits de cette boutique sont inclus
          console.log(`\n📦 Notification pour Vendeur ID ${sellerId} (${shopName}):`);
          console.log(`   - Commande: #${orderId}`);
          console.log(`   - Produits de ${shopName} uniquement (${shopItems.length} articles):`);
          shopItems.forEach(item => {
            console.log(`     • ${item.name} (x${item.quantity}) - ${item.price} FCFA`);
          });
          console.log(`   - Sous-total boutique: ${shopSubtotal} FCFA`);
          console.log(`   - Commission livraison: ${shopDeliveryFee} FCFA`);
          console.log(`   - Total boutique: ${shopSubtotal + shopDeliveryFee} FCFA`);
          console.log(`   ✅ NE contient PAS les produits des autres boutiques`);
          
          notifySellerNewOrder(sellerId, {
            orderId: orderId, // Même orderId pour tous (une seule commande)
            buyerName: buyerName,
            shopName: shopName, // ✅ Nom de SA boutique uniquement
            subtotal: shopSubtotal, // ✅ Sous-total de SES produits uniquement
            deliveryCommission: shopDeliveryFee,
            total: shopSubtotal + shopDeliveryFee, // ✅ Total de SA boutique uniquement
            items: shopItems.map(item => ({ // ✅ UNIQUEMENT SES produits
              productId: item.product_id,
              productName: item.name,
              quantity: item.quantity,
              price: item.price
            })),
            paymentMethod: paymentMethod,
            isMultiShop: isMultiShopOrder,
            shopCount: uniqueShops.length,
            timestamp: new Date().toISOString()
          });
          
          console.log(`   ✅ Notification envoyée avec succès à ${shopName}`);
        }
      }
      
      console.log(`\n✅ ${uniqueShops.length} notification(s) envoyée(s) - Chaque vendeur a reçu uniquement ses produits\n`);
    } catch (notificationError) {
      console.error('Erreur lors de la notification pour nouvelle commande:', notificationError);
      // Ne pas faire échouer la création de commande pour une erreur de notification
    }

    console.log('Order created successfully:', { 
      orderId, 
      total, 
      paymentMethod, 
      deliveryCode,
      isMultiShop: isMultiShopOrder,
      shopCount: uniqueShops.length
    });

    res.status(201).json({
      message: isMultiShopOrder 
        ? `Commande multi-boutiques créée avec succès (${uniqueShops.length} boutiques)` 
        : 'Order created successfully',
      orderIds: orderIds,
      deliveryCode: deliveryCode // Envoyer le code de validation au frontend pour affichage immédiat
    });

  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getOrders = async (req, res) => {
  try {
    const buyerId = req.user.id;

    // ✅ NOUVEAU: LEFT JOIN pour supporter shop_id NULL (commandes multi-boutiques)
    const [orders] = await pool.query(`
      SELECT o.*, s.name as shop_name, s.logo as shop_logo
      FROM orders o
      LEFT JOIN shops s ON o.shop_id = s.id
      WHERE o.buyer_id = ?
      ORDER BY o.created_at DESC
    `, [buyerId]);

    // ✅ NOUVEAU: Enrichir chaque commande avec les informations des boutiques
    for (const order of orders) {
      const [orderItems] = await pool.query(`
        SELECT 
          oi.*,
          p.name as product_name,
          p.image as product_image,
          p.price as product_price,
          p.shop_id,
          s.name as shop_name,
          s.logo as shop_logo,
          s.address as shop_address
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        JOIN shops s ON p.shop_id = s.id
        WHERE oi.order_id = ?
      `, [order.id]);
      
      // Map les items pour avoir la bonne structure (inclure le nom de la boutique pour chaque produit)
      order.items = orderItems.map(item => ({
        id: item.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price,
        name: item.product_name,
        image: item.product_image,
        shop_name: item.shop_name, // ✅ NOUVEAU: Nom de la boutique spécifique de chaque produit
        shop_id: item.shop_id // ✅ NOUVEAU: ID de la boutique
      }));
      
      // Log pour déboguer
      if (order.items.length > 0) {
        console.log(`📦 Backend - Commande ${order.id} - Items formatés:`, order.items.map(item => ({
          name: item.name,
          image: item.image
        })));
      }
      
      // Créer la structure shops avec les produits regroupés par boutique
      const shopsMap = new Map();
      
      for (const item of orderItems) {
        if (!shopsMap.has(item.shop_id)) {
          shopsMap.set(item.shop_id, {
            id: item.shop_id,
            name: item.shop_name,
            logo: item.shop_logo,
            address: item.shop_address || 'Adresse non renseignée',
            products: []
          });
        }
        
        shopsMap.get(item.shop_id).products.push({
          name: item.product_name,
          image: item.product_image,
          quantity: item.quantity,
          price: item.price
        });
      }
      
      order.shops = Array.from(shopsMap.values());
      
      // Si shop_name est null (commande multi-boutiques), afficher les noms des boutiques
      if (!order.shop_name && order.shops.length > 0) {
        const shopNamesArray = order.shops.map(shop => shop.name);
        if (shopNamesArray.length > 1) {
          // Joindre avec des virgules et "et" pour la dernière
          const lastShop = shopNamesArray.pop();
          order.shop_name = shopNamesArray.join(', ') + ' et ' + lastShop;
        } else {
          order.shop_name = shopNamesArray[0];
        }
        // Utiliser le logo de la première boutique par défaut
        order.shop_logo = order.shops[0].logo;
      }
    }

    res.status(200).json({ orders });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getOrderById = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { id } = req.params;

    // ✅ NOUVEAU: Get order with items - LEFT JOIN pour supporter shop_id NULL
    const [orders] = await pool.query(`
      SELECT o.*, s.name as shop_name, s.logo as shop_logo
      FROM orders o
      LEFT JOIN shops s ON o.shop_id = s.id
      WHERE o.id = ? AND o.buyer_id = ?
    `, [id, buyerId]);

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }

    const order = orders[0];

    // ✅ NOUVEAU: Get order items avec informations des boutiques
    const [orderItems] = await pool.query(`
      SELECT 
        oi.*, 
        p.name, 
        p.image,
        p.shop_id,
        s.name as shop_name,
        s.logo as shop_logo,
        s.address as shop_address
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      WHERE oi.order_id = ?
    `, [id]);

    // ✅ NOUVEAU: Créer la structure shops avec les produits regroupés par boutique
    const shopsMap = new Map();
    
    for (const item of orderItems) {
      if (!shopsMap.has(item.shop_id)) {
        shopsMap.set(item.shop_id, {
          id: item.shop_id,
          name: item.shop_name,
          logo: item.shop_logo,
          address: item.shop_address || 'Adresse non renseignée',
          products: []
        });
      }
      
      shopsMap.get(item.shop_id).products.push({
        id: item.id,
        product_id: item.product_id,
        name: item.name,
        image: item.image,
        quantity: item.quantity,
        price: item.price
      });
    }
    
    const shops = Array.from(shopsMap.values());
    
    // Si shop_name est null (commande multi-boutiques), afficher les noms des boutiques
    if (!order.shop_name && shops.length > 0) {
      const shopNamesArray = shops.map(shop => shop.name);
      if (shopNamesArray.length > 1) {
        // Joindre avec des virgules et "et" pour la dernière
        const lastShop = shopNamesArray.pop();
        order.shop_name = shopNamesArray.join(', ') + ' et ' + lastShop;
      } else {
        order.shop_name = shopNamesArray[0];
      }
      order.shop_logo = shops[0].logo;
    }

    // Format the order data
    const formattedOrder = {
      id: order.id,
      buyer_id: order.buyer_id,
      shop_id: order.shop_id,
      status: order.status,
      total: order.total,
      delivery_commission: order.delivery_commission || 0,
      payment_method: order.payment_method,
      shipping_address: order.shipping_address,
      created_at: order.created_at,
      shop_name: order.shop_name,
      shop_logo: order.shop_logo,
      shops: shops, // ✅ NOUVEAU: Ajouter la liste des boutiques
      items: orderItems.map(item => ({
        id: item.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price,
        name: item.name,
        image: item.image,
        shop_id: item.shop_id, // ✅ NOUVEAU: Ajouter shop_id pour chaque item
        shop_name: item.shop_name // ✅ NOUVEAU: Ajouter shop_name pour chaque item
      }))
    };

    res.status(200).json(formattedOrder);
  } catch (error) {
    console.error('Get order by ID error:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// Wishlist functions
const addToWishlist = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({ message: 'Product ID is required' });
    }

    // Check if product exists
    const [products] = await pool.query(
      'SELECT id, name FROM products WHERE id = ? AND stock > 0',
      [productId]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found or out of stock' });
    }

    // Check if already in wishlist
    const [existing] = await pool.query(
      'SELECT id FROM wishlists WHERE buyer_id = ? AND product_id = ?',
      [buyerId, productId]
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: 'Product already in wishlist' });
    }

    // Add to wishlist
    await pool.query(
      'INSERT INTO wishlists (buyer_id, product_id) VALUES (?, ?)',
      [buyerId, productId]
    );

    res.status(201).json({
      message: 'Product added to wishlist successfully',
      item: {
        product_id: productId,
        product_name: products[0].name
      }
    });
  } catch (error) {
    console.error('Add to wishlist error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getWishlist = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { page = 1, limit = 10, category } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    const params = [buyerId];

    if (category) {
      whereClause = ' AND p.category = ?';
      params.push(category);
    }

    // Get wishlist items with product details
    const [wishlistItems] = await pool.query(`
      SELECT
        w.id as wishlist_id,
        w.created_at as added_at,
        p.id,
        p.name,
        p.description,
        p.price,
        p.promotionalPrice,
        p.stock,
        p.category,
        p.image,
        p.images,
        p.variants,
        s.id as shop_id,
        s.name as shop_name,
        s.logo as shop_logo
      FROM wishlists w
      JOIN products p ON w.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      WHERE w.buyer_id = ? ${whereClause}
      ORDER BY w.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    // Get total count
    const [countResult] = await pool.query(`
      SELECT COUNT(*) as total
      FROM wishlists w
      JOIN products p ON w.product_id = p.id
      WHERE w.buyer_id = ? ${whereClause}
    `, params);

    const total = countResult[0].total;

    // Process variants and promotional prices
    const processedItems = wishlistItems.map(item => {
      // Parse variants if needed
      if (item.variants && typeof item.variants === 'string') {
        try {
          item.variants = JSON.parse(item.variants);
        } catch (e) {
          item.variants = {};
        }
      }

      // Handle promotional price
      if (item.promotionalPrice && item.promotionalPrice < item.price) {
        item.originalPrice = item.price;
        item.isOnSale = true;
      }

      // Parse images if needed
      if (item.images && typeof item.images === 'string') {
        try {
          item.images = JSON.parse(item.images);
        } catch (e) {
          item.images = [item.image].filter(Boolean);
        }
      }

      return item;
    });

    res.status(200).json({
      items: processedItems,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get wishlist error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const removeFromWishlist = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { productId } = req.params;

    // Check if item exists in wishlist
    const [existing] = await pool.query(
      'SELECT id FROM wishlists WHERE buyer_id = ? AND product_id = ?',
      [buyerId, productId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Product not found in wishlist' });
    }

    // Remove from wishlist
    await pool.query(
      'DELETE FROM wishlists WHERE buyer_id = ? AND product_id = ?',
      [buyerId, productId]
    );

    res.status(200).json({ message: 'Product removed from wishlist successfully' });
  } catch (error) {
    console.error('Remove from wishlist error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Review functions (simplified)
const addReview = async (req, res) => {
  try {
    const { productId } = req.params;
    const { rating, comment } = req.body;
    const buyerId = req.user.id;

    // Check if product exists
    const [product] = await pool.query('SELECT id FROM products WHERE id = ?', [productId]);
    if (product.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Produit non trouvé'
      });
    }

    // Insert or update review (ON DUPLICATE KEY UPDATE)
    await pool.query(
      `INSERT INTO reviews (product_id, buyer_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
       rating = VALUES(rating),
       comment = VALUES(comment),
       created_at = NOW()`,
      [productId, buyerId, rating, comment]
    );

    res.status(201).json({
      success: true,
      message: 'Avis ajouté avec succès'
    });
  } catch (error) {
    console.error('Error adding review:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de l\'ajout de l\'avis'
    });
  }
};

// Shop review functions
const addShopReview = async (req, res) => {
  try {
    const { shopId } = req.params;
    const { rating, comment } = req.body;
    const buyerId = req.user.id;

    // Check if shop exists and is active
    const [shop] = await pool.query('SELECT id, name FROM shops WHERE id = ? AND is_active = 1', [shopId]);
    if (shop.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Boutique non trouvée ou inactive'
      });
    }

    // Check if shop_reviews table exists, create if not
    try {
      await pool.query('SELECT 1 FROM shop_reviews LIMIT 1');
    } catch (tableError) {
      if (tableError.code === 'ER_NO_SUCH_TABLE') {
        console.log('🔄 Table shop_reviews n\'existe pas. Création en cours...');

        // Create shop_reviews table
        const createTableSQL = `
          CREATE TABLE \`shop_reviews\` (
            \`id\` INTEGER NOT NULL AUTO_INCREMENT,
            \`shop_id\` INTEGER NOT NULL,
            \`buyer_id\` INTEGER NOT NULL,
            \`rating\` INTEGER NOT NULL,
            \`comment\` TEXT NULL,
            \`created_at\` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
            INDEX \`shop_id\`(\`shop_id\`),
            INDEX \`buyer_id\`(\`buyer_id\`),
            UNIQUE KEY \`unique_shop_buyer\` (\`shop_id\`, \`buyer_id\`),
            PRIMARY KEY (\`id\`)
          ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        `;

        await pool.query(createTableSQL);

        // Add foreign key constraints
        const addForeignKeysSQL = `
          ALTER TABLE \`shop_reviews\`
          ADD CONSTRAINT \`shop_reviews_ibfk_1\` FOREIGN KEY (\`shop_id\`) REFERENCES \`shops\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION,
          ADD CONSTRAINT \`shop_reviews_ibfk_2\` FOREIGN KEY (\`buyer_id\`) REFERENCES \`users\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION
        `;

        await pool.query(addForeignKeysSQL);

        console.log('✅ Table shop_reviews créée avec succès !');
      } else {
        throw tableError;
      }
    }

    // Insert or update shop review (ON DUPLICATE KEY UPDATE)
    await pool.query(
      `INSERT INTO shop_reviews (shop_id, buyer_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE
       rating = VALUES(rating),
       comment = VALUES(comment),
       created_at = NOW()`,
      [shopId, buyerId, rating, comment]
    );

    res.status(201).json({
      success: true,
      message: 'Avis de boutique ajouté avec succès'
    });
  } catch (error) {
    console.error('Error adding shop review:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de l\'ajout de l\'avis de boutique'
    });
  }
};

const getShopReviews = async (req, res) => {
  try {
    const { shopId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Check if shop exists
    const [shop] = await pool.query('SELECT id FROM shops WHERE id = ? AND is_active = 1', [shopId]);
    if (shop.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Boutique non trouvée ou inactive'
      });
    }

    // Get reviews
    const [reviews] = await pool.query(`
      SELECT
        sr.*,
        u.full_name as reviewer_name,
        u.avatar as reviewer_avatar
      FROM shop_reviews sr
      JOIN users u ON sr.buyer_id = u.id
      WHERE sr.shop_id = ?
      ORDER BY sr.created_at DESC
      LIMIT ? OFFSET ?
    `, [shopId, limit, offset]);

    // Get total count
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM shop_reviews WHERE shop_id = ?',
      [shopId]
    );
    const total = countResult[0].total;

    // Transform reviews
    const transformedReviews = reviews.map(review => ({
      id: review.id,
      buyer_id: review.buyer_id,
      shop_id: review.shop_id,
      rating: review.rating,
      comment: review.comment,
      created_at: review.created_at,
      reviewer_name: review.reviewer_name,
      reviewer_avatar: review.reviewer_avatar ? `${process.env.BACKEND_URL || 'http://localhost:4000'}/uploads/avatars/${review.reviewer_avatar}` : null
    }));

    res.json({
      reviews: transformedReviews,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error fetching shop reviews:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des avis de boutique'
    });
  }
};

const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    // Get reviews
    const [reviews] = await pool.query(`
      SELECT
        r.*,
        u.full_name as reviewer_name,
        u.avatar as reviewer_avatar
      FROM reviews r
      JOIN users u ON r.buyer_id = u.id
      WHERE r.product_id = ?
      ORDER BY r.created_at DESC
      LIMIT ? OFFSET ?
    `, [productId, limit, offset]);

    // Get total count
    const [countResult] = await pool.query(
      'SELECT COUNT(*) as total FROM reviews WHERE product_id = ?',
      [productId]
    );
    const total = countResult[0].total;

    // Transform reviews
    const transformedReviews = reviews.map(review => ({
      id: review.id,
      buyer_id: review.buyer_id,
      product_id: review.product_id,
      rating: review.rating,
      comment: review.comment,
      created_at: review.created_at,
      reviewer_name: review.reviewer_name,
      reviewer_avatar: review.reviewer_avatar ? `${process.env.BACKEND_URL || 'http://localhost:4000'}/uploads/avatars/${review.reviewer_avatar}` : null
    }));

    res.json({
      reviews: transformedReviews,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Error fetching product reviews:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des avis'
    });
  }
};

// Shop functions (simplified)
const getShops = async (req, res) => {
  try {
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE is_active = 1 ORDER BY created_at DESC'
    );

    res.status(200).json({ shops });
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Buyer stats
const getBuyerStats = async (req, res) => {
  try {
    const buyerId = req.user.id;

    // Get total orders count
    const [orderCountResult] = await pool.query(
      'SELECT COUNT(*) as totalOrders FROM orders WHERE buyer_id = ?',
      [buyerId]
    );

    // Get total spent amount
    const [totalSpentResult] = await pool.query(
      'SELECT COALESCE(SUM(total), 0) as totalSpent FROM orders WHERE buyer_id = ? AND status != "cancelled"',
      [buyerId]
    );

    // Get wishlist/favorites count
    const [wishlistCountResult] = await pool.query(
      'SELECT COUNT(*) as favoritesCount FROM wishlists WHERE buyer_id = ?',
      [buyerId]
    );

    // Calculate loyalty points (1 point per 1000 F CFA spent)
    const totalSpent = parseFloat(totalSpentResult[0].totalSpent) || 0;
    const loyaltyPoints = Math.floor(totalSpent / 1000);

    // Get recent orders count (last 30 days)
    const [recentOrdersResult] = await pool.query(
      'SELECT COUNT(*) as recentOrders FROM orders WHERE buyer_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
      [buyerId]
    );

    // Get status breakdown
    const [statusBreakdownResult] = await pool.query(
      `SELECT status, COUNT(*) as count 
       FROM orders 
       WHERE buyer_id = ? 
       GROUP BY status`,
      [buyerId]
    );

    const stats = {
      totalOrders: orderCountResult[0].totalOrders,
      totalSpent: totalSpent,
      loyaltyPoints: loyaltyPoints,
      favoritesCount: wishlistCountResult[0].favoritesCount,
      recentOrders: recentOrdersResult[0].recentOrders,
      statusBreakdown: statusBreakdownResult
    };

    res.status(200).json(stats);
  } catch (error) {
    console.error('Get buyer stats error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la récupération des statistiques' });
  }
};

// Address functions (using the new names)
const getAddresses = getBuyerAddresses;
const addAddress = createBuyerAddress;
const updateAddress = updateBuyerAddress;
const deleteAddress = deleteBuyerAddress;

// Notification functions
const getNotifications = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { getBuyerNotifications } = require('../services/buyerNotificationService');
    
    const result = await getBuyerNotifications(buyerId);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        data: {
          notifications: result.notifications
        }
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des notifications',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Erreur dans getNotifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur du serveur',
      error: error.message
    });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const buyerId = req.user.id;
    // Param name in route is ":id"; ensure we read and validate it properly
    const { id } = req.params;
    const notificationId = parseInt(id, 10);

    if (!notificationId || Number.isNaN(notificationId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de notification invalide'
      });
    }

    const { markNotificationAsRead } = require('../services/buyerNotificationService');
    
    const result = await markNotificationAsRead(notificationId, buyerId);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Notification marquée comme lue'
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.error || 'Erreur lors de la mise à jour de la notification'
      });
    }
  } catch (error) {
    console.error('Erreur dans markNotificationRead:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur du serveur',
      error: error.message
    });
  }
};

const markAllNotificationsRead = async (req, res) => {
  try {
    const buyerId = req.user.id;
    
    // Marquer toutes les notifications comme lues
    const [result] = await pool.query(
      'UPDATE notifications SET is_read = true WHERE user_id = ? AND is_read = false',
      [buyerId]
    );
    
    res.status(200).json({
      success: true,
      message: `${result.affectedRows} notifications marquées comme lues`
    });
  } catch (error) {
    console.error('Erreur dans markAllNotificationsRead:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur du serveur',
      error: error.message
    });
  }
};

const deleteNotification = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { id } = req.params;
    const notificationId = parseInt(id, 10);

    if (isNaN(notificationId)) {
      return res.status(400).json({
        success: false,
        message: 'ID de notification invalide'
      });
    }

    const { deleteBuyerNotification } = require('../services/buyerNotificationService');
    
    const result = await deleteBuyerNotification(notificationId, buyerId);
    
    if (result.success) {
      res.status(200).json({
        success: true,
        message: 'Notification supprimée avec succès'
      });
    } else {
      res.status(404).json({
        success: false,
        message: result.error || 'Notification non trouvée'
      });
    }
  } catch (error) {
    console.error('Erreur dans deleteNotification:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur du serveur',
      error: error.message
    });
  }
};

const deleteAllNotifications = async (req, res) => {
  try {
    const buyerId = req.user.id;

    const { deleteAllBuyerNotifications } = require('../services/buyerNotificationService');

    const result = await deleteAllBuyerNotifications(buyerId);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: `${result.count} notifications supprimées avec succès`
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.error || 'Erreur lors de la suppression des notifications'
      });
    }
  } catch (error) {
    console.error('Erreur dans deleteAllNotifications:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur du serveur',
      error: error.message
    });
  }
};

// Shop likes functions
const addShopLike = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { shopId } = req.body;

    if (!shopId) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    // Check if shop exists and is active
    const [shops] = await pool.query(
      'SELECT id, name FROM shops WHERE id = ? AND is_active = 1',
      [shopId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found or inactive' });
    }

    // Check if already liked
    const [existing] = await pool.query(
      'SELECT id FROM shop_likes WHERE buyer_id = ? AND shop_id = ?',
      [buyerId, shopId]
    );

    if (existing.length > 0) {
      return res.status(409).json({ message: 'Shop already liked' });
    }

    // Add to shop likes
    await pool.query(
      'INSERT INTO shop_likes (buyer_id, shop_id) VALUES (?, ?)',
      [buyerId, shopId]
    );

    res.status(201).json({
      message: 'Shop added to likes successfully',
      item: {
        shop_id: shopId,
        shop_name: shops[0].name
      }
    });
  } catch (error) {
    console.error('Add shop like error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const getShopLikes = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // Get shop likes with shop details
    const [shopLikes] = await pool.query(`
      SELECT
        sl.id as like_id,
        sl.created_at as liked_at,
        s.id,
        s.name,
        s.description,
        s.logo,
        s.category,
        s.address,
        s.phone,
        s.email,
        s.is_certified,
        s.certified_at,
        s.latitude,
        s.longitude,
        s.opening_hours,
        s.facebook_url,
        s.twitter_url,
        s.instagram_url,
        s.youtube_url,
        s.footer_description,
        COUNT(p.id) as total_products
      FROM shop_likes sl
      JOIN shops s ON sl.shop_id = s.id
      LEFT JOIN products p ON s.id = p.shop_id AND p.stock > 0
      WHERE sl.buyer_id = ?
      GROUP BY s.id, sl.id, sl.created_at
      ORDER BY sl.created_at DESC
      LIMIT ? OFFSET ?
    `, [buyerId, parseInt(limit), offset]);

    // Get total count
    const [countResult] = await pool.query(`
      SELECT COUNT(*) as total
      FROM shop_likes
      WHERE buyer_id = ?
    `, [buyerId]);

    const total = countResult[0].total;

    res.status(200).json({
      shops: shopLikes,
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get shop likes error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const removeShopLike = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { shopId } = req.params;

    // Check if like exists
    const [existing] = await pool.query(
      'SELECT id FROM shop_likes WHERE buyer_id = ? AND shop_id = ?',
      [buyerId, shopId]
    );

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Shop not found in likes' });
    }

    // Remove from shop likes
    await pool.query(
      'DELETE FROM shop_likes WHERE buyer_id = ? AND shop_id = ?',
      [buyerId, shopId]
    );

    res.status(200).json({ message: 'Shop removed from likes successfully' });
  } catch (error) {
    console.error('Remove shop like error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const isShopLiked = async (req, res) => {
  try {
    const buyerId = req.user.id;
    const { shopId } = req.params;

    const [likes] = await pool.query(
      'SELECT id FROM shop_likes WHERE buyer_id = ? AND shop_id = ?',
      [buyerId, shopId]
    );

    res.status(200).json({
      isLiked: likes.length > 0,
      likeId: likes.length > 0 ? likes[0].id : null
    });
  } catch (error) {
    console.error('Check shop like error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getCongoCities,
  getCityDistricts,
  createBuyerAddress,
  getBuyerAddresses,
  updateBuyerAddress,
  deleteBuyerAddress,
  setDefaultAddress,
  // Additional functions for routes compatibility
  getProducts,
  getProductById,
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  getCartSummary,
  validateCart,
  syncCart,
  createOrder,
  getOrders,
  getOrderById,
  addToWishlist,
  getWishlist,
  removeFromWishlist,
  addReview,
  getProductReviews,
  addShopReview,
  getShopReviews,
  getShops,
  getBuyerStats,
  getAddresses,
  addAddress,
  updateAddress,
  deleteAddress,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  deleteAllNotifications,
  // Shop likes functions
  addShopLike,
  getShopLikes,
  removeShopLike,
  isShopLiked
};