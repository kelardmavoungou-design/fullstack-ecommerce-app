const pool = require('../config/database');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { notifyAdminsNewShop } = require('../services/websocketService');

// Utility function to save base64 image
const saveBase64Image = (base64Data, folder) => {
  try {
    // Check if base64 data is provided
    if (!base64Data || !base64Data.includes('base64,')) {
      return null;
    }

    // Extract base64 data
    const base64Image = base64Data.split('base64,')[1];
    const mimeType = base64Data.split('base64,')[0].split(':')[1].split(';')[0];
    const extension = mimeType.split('/')[1];

    // Generate unique filename
    const filename = `shop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.${extension}`;
    const filepath = path.join(__dirname, '..', 'uploads', folder, filename);

    // Ensure directory exists
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Save file
    fs.writeFileSync(filepath, base64Image, 'base64');

    // Return relative path for database storage
    return `/uploads/${folder}/${filename}`;
  } catch (error) {
    console.error('Error saving base64 image:', error);
    return null;
  }
};

// Validation functions for Alibaba algorithm
const validateShopName = (name) => {
  if (!name || typeof name !== 'string') {
    return { valid: false, message: 'Le nom de la boutique est requis' };
  }

  const trimmedName = name.trim();

  // Check length (3-50 characters)
  if (trimmedName.length < 3 || trimmedName.length > 50) {
    return { valid: false, message: 'Le nom doit contenir entre 3 et 50 caractères' };
  }

  // Check for forbidden characters
  const forbiddenChars = /[<>\"'&]/;
  if (forbiddenChars.test(trimmedName)) {
    return { valid: false, message: 'Le nom contient des caractères interdits (< > " \' &)' };
  }

  // Check for excessive special characters
  const specialChars = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/g;
  const specialCount = (trimmedName.match(specialChars) || []).length;
  if (specialCount > trimmedName.length * 0.3) {
    return { valid: false, message: 'Le nom contient trop de caractères spéciaux' };
  }

  return { valid: true, name: trimmedName };
};

const validateShopDescription = (description) => {
  if (!description) return { valid: true, description: '' };

  if (description.length > 500) {
    return { valid: false, message: 'La description ne peut pas dépasser 500 caractères' };
  }

  // Check for forbidden characters
  const forbiddenChars = /[<>\"'&]/;
  if (forbiddenChars.test(description)) {
    return { valid: false, message: 'La description contient des caractères interdits' };
  }

  return { valid: true, description: description.trim() };
};

// Create a new shop - Alibaba Algorithm
const createShop = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const {
      name,
      description,
      logo,
      image,
      address,
      phone,
      email,
      opening_hours,
      facebook_url,
      twitter_url,
      instagram_url,
      youtube_url,
      footer_description,
      category
    } = req.body;

    console.log('Shop creation request:', { name, description, logo, image, address, category });

    // Step 1: Validate shop name (Alibaba requirement)
    const nameValidation = validateShopName(name);
    console.log('Name validation result:', nameValidation);
    if (!nameValidation.valid) {
      return res.status(400).json({ message: nameValidation.message });
    }

    // Step 2: Validate description
    const descValidation = validateShopDescription(description);
    if (!descValidation.valid) {
      return res.status(400).json({ message: descValidation.message });
    }

    // Step 3: Check if shop name is unique for this seller
    const [existingShops] = await pool.query(
      'SELECT id FROM shops WHERE seller_id = ? AND name = ? AND is_active = 1',
      [sellerId, nameValidation.name]
    );

    if (existingShops.length > 0) {
      return res.status(400).json({ message: 'Vous avez déjà une boutique avec ce nom' });
    }

    // Step 4: Process logo if provided
    let logoPath = null;
    if (logo && logo.includes('base64,')) {
      logoPath = saveBase64Image(logo, 'logos');
    }

    // Step 5: Process image if provided (use as logo if no logo provided)
    let imagePath = logoPath; // Default to logo
    if (image && image.includes('base64,')) {
      imagePath = saveBase64Image(image, 'logos');
    }

    // Step 6: Create shop (automatically visible)
    console.log('Inserting shop with values:', [
      sellerId,
      nameValidation.name,
      descValidation.description,
      imagePath,
      address || null,
      phone || null,
      email || null,
      opening_hours || null,
      facebook_url || null,
      twitter_url || null,
      instagram_url || null,
      youtube_url || null,
      footer_description || null,
      category || null
    ]);

    const [result] = await pool.query(
      `INSERT INTO shops (
        seller_id,
        name,
        description,
        logo,
        address,
        phone,
        email,
        opening_hours,
        facebook_url,
        twitter_url,
        instagram_url,
        youtube_url,
        footer_description,
        category
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sellerId,
        nameValidation.name,
        descValidation.description,
        imagePath,
        address || null,
        phone || null,
        email || null,
        opening_hours || null,
        facebook_url || null,
        twitter_url || null,
        instagram_url || null,
        youtube_url || null,
        footer_description || null,
        category || null
      ]
    );

    const shopId = result.insertId;
    console.log('Shop inserted with ID:', shopId);

    // Verify what was actually inserted
    const [verifyResult] = await pool.query('SELECT * FROM shops WHERE id = ?', [shopId]);
    console.log('Verification - Shop data in database:', verifyResult[0]);

    // Notifier les administrateurs de la nouvelle boutique
    try {
      const [sellerInfo] = await pool.query('SELECT full_name FROM users WHERE id = ?', [sellerId]);
      const sellerName = sellerInfo[0]?.full_name || 'Vendeur inconnu';
      
      notifyAdminsNewShop({
        id: shopId,
        name: nameValidation.name,
        sellerName: sellerName,
        description: descValidation.description,
        category: category || 'Général'
      });
    } catch (notificationError) {
      console.error('Erreur lors de la notification admin pour nouvelle boutique:', notificationError);
      // Ne pas faire échouer la création de boutique pour une erreur de notification
    }

    // Step 7: Return created shop (Alibaba algorithm)
    res.status(201).json({
      message: 'Boutique créée avec succès ! Elle est maintenant visible par les acheteurs.',
      shop: {
        id: shopId,
        seller_id: sellerId,
        name: nameValidation.name,
        description: descValidation.description,
        logo: imagePath,
        created_at: new Date()
      }
    });
  } catch (error) {
    console.error('Create shop error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la création de la boutique' });
  }
};

// Get seller's shops
const getShops = async (req, res) => {
  try {
    const sellerId = req.user.id;

    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE seller_id = ? ORDER BY created_at DESC',
      [sellerId]
    );

    // Get stats for each shop
    for (const shop of shops) {
      // Get product count
      const [productCount] = await pool.query(
        'SELECT COUNT(*) as count FROM products WHERE shop_id = ?',
        [shop.id]
      );
      shop.product_count = productCount[0].count;

      // Get order count
      const [orderCount] = await pool.query(
        'SELECT COUNT(*) as count FROM orders WHERE shop_id = ?',
        [shop.id]
      );
      shop.order_count = orderCount[0].count;

      // Get total sales
      const [salesResult] = await pool.query(
        'SELECT SUM(total) as total_sales FROM orders WHERE shop_id = ? AND status IN ("paid", "shipped", "delivered")',
        [shop.id]
      );
      shop.total_sales = salesResult[0].total_sales || 0;

      // Get monthly sales (last 30 days)
      const [monthlySalesResult] = await pool.query(
        'SELECT SUM(total) as monthly_revenue FROM orders WHERE shop_id = ? AND status IN ("paid", "shipped", "delivered") AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
        [shop.id]
      );
      shop.monthly_revenue = monthlySalesResult[0].monthly_revenue || 0;

      // Get monthly order count (last 30 days)
      const [monthlyOrderCount] = await pool.query(
        'SELECT COUNT(*) as count FROM orders WHERE shop_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
        [shop.id]
      );
      shop.monthly_order_count = monthlyOrderCount[0].count || 0;
    }

    res.status(200).json({ shops });
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get shop details
const getShopById = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { id } = req.params;

    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [id, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const shop = shops[0];

    // Get product count
    const [productCount] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE shop_id = ?',
      [shop.id]
    );
    shop.product_count = productCount[0].count;

    // Get order count
    const [orderCount] = await pool.query(
      'SELECT COUNT(*) as count FROM orders WHERE shop_id = ?',
      [shop.id]
    );
    shop.order_count = orderCount[0].count;

    // Get total sales
    const [salesResult] = await pool.query(
      'SELECT SUM(total) as total_sales FROM orders WHERE shop_id = ? AND status IN ("paid", "shipped", "delivered")',
      [shop.id]
    );
    shop.total_sales = salesResult[0].total_sales || 0;

    res.status(200).json({ shop });
  } catch (error) {
    console.error('Get shop by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update shop
const updateShop = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { id } = req.params;
    const { name, description, logo, is_active, address, category } = req.body;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [id, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Validate name if provided
    let validatedName = name;
    if (name !== undefined) {
      const nameValidation = validateShopName(name);
      if (!nameValidation.valid) {
        return res.status(400).json({ message: nameValidation.message });
      }
      validatedName = nameValidation.name;
    }

    // Validate description if provided
    let validatedDesc = description;
    if (description !== undefined) {
      const descValidation = validateShopDescription(description);
      if (!descValidation.valid) {
        return res.status(400).json({ message: descValidation.message });
      }
      validatedDesc = descValidation.description;
    }

    // Process logo if provided and it's base64
    let logoPath = logo;
    if (logo && logo.includes('base64,')) {
      logoPath = saveBase64Image(logo, 'logos');
    }

    // Build dynamic update query - only update fields that are provided
    const updates = [];
    const params = [];

    if (validatedName !== undefined) {
      updates.push('name = ?');
      params.push(validatedName);
    }

    if (validatedDesc !== undefined) {
      updates.push('description = ?');
      params.push(validatedDesc);
    }

    if (logoPath !== undefined) {
      updates.push('logo = ?');
      params.push(logoPath);
    }

    if (is_active !== undefined) {
      updates.push('is_active = ?');
      params.push(is_active);
    }

    if (address !== undefined) {
      updates.push('address = ?');
      params.push(address);
    }

    if (category !== undefined) {
      updates.push('category = ?');
      params.push(category);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'Aucune donnée à mettre à jour' });
    }

    // Add shop ID to params
    params.push(id);

    // Update shop with dynamic query
    const query = `UPDATE shops SET ${updates.join(', ')} WHERE id = ?`;
    await pool.query(query, params);

    res.status(200).json({ message: 'Boutique mise à jour avec succès' });
  } catch (error) {
    console.error('Update shop error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour' });
  }
};


// Validation functions for product creation (Alibaba algorithm)
const validateProductData = (data) => {
  const { name, price, stock } = data;
  const errors = [];

  // Validate name
  if (!name || typeof name !== 'string') {
    errors.push('Le nom du produit est requis');
  } else {
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.push('Le nom doit contenir entre 2 et 100 caractères');
    }
    // Check for forbidden characters
    const forbiddenChars = /[<>\"'&]/;
    if (forbiddenChars.test(trimmedName)) {
      errors.push('Le nom contient des caractères interdits');
    }
  }

  // Validate price
  if (price === undefined || price === null) {
    errors.push('Le prix est requis');
  } else {
    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice < 0) {
      errors.push('Le prix doit être un nombre positif');
    }
    if (numPrice > 999999.99) {
      errors.push('Le prix ne peut pas dépasser 999,999.99 F CFA');
    }
  }

  // Validate stock
  if (stock === undefined || stock === null) {
    errors.push('Le stock est requis');
  } else {
    const numStock = parseInt(stock);
    if (isNaN(numStock) || numStock < 0) {
      errors.push('Le stock doit être un nombre positif ou nul');
    }
  }

  // Validate description if provided
  if (data.description && data.description.length > 1000) {
    errors.push('La description ne peut pas dépasser 1000 caractères');
  }

  return {
    valid: errors.length === 0,
    errors,
    validatedData: {
      name: name?.trim(),
      description: data.description?.trim() || '',
      price: parseFloat(price),
      stock: parseInt(stock),
      category: data.category?.trim() || ''
    }
  };
};

// Create a new product - Alibaba Algorithm
const createProduct = async (req, res) => {
  console.log('🚀🚀🚀 BACKEND createProduct START');
  try {
    const sellerId = req.user.id;
    const { shopId } = req.params;
    const {
      name,
      description,
      price,
      stock,
      category,
      variants,
      attributes,
      sizes,
      colors,
      brand,
      mainImage,
      images,
      additionalImages,
      isActive,
      image,
      promotionalPrice
    } = req.body;

    console.log('🚀🚀🚀 BACKEND CreateProduct - Full req.body:', JSON.stringify(req.body, null, 2));
    console.log('🚀🚀🚀 BACKEND CreateProduct - req.body keys:', Object.keys(req.body));
    console.log('🚀🚀🚀 BACKEND CreateProduct - req.body.image exists:', !!req.body.image);
    console.log('🚀🚀🚀 BACKEND CreateProduct - req.body.additionalImages exists:', !!req.body.additionalImages);
    console.log('🚀🚀🚀 BACKEND CreateProduct destructured:', { sellerId, shopId, name, description, price, stock, category, image, additionalImages });

    // Step 1: Check if shop exists and belongs to seller (Alibaba requirement)
    console.log('🚀🚀🚀 BACKEND Step 1: Checking shop existence for shopId:', shopId, 'sellerId:', sellerId);
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [parseInt(shopId), sellerId]
    );

    console.log('🚀🚀🚀 BACKEND Shop lookup result:', { shopId, sellerId, shopsFound: shops.length, shops });

    if (shops.length === 0) {
      console.log('🚀🚀🚀 BACKEND Shop not found or access denied for shopId:', shopId, 'sellerId:', sellerId);
      return res.status(404).json({ message: 'Boutique non trouvée ou vous n\'avez pas les droits d\'accès' });
    }

    const shop = shops[0];
    console.log('🚀🚀🚀 BACKEND Shop found:', shop);

    // Step 2: Validate product data (Alibaba requirement)
    console.log('🚀🚀🚀 BACKEND Step 2: Validating product data:', { name, description, price, stock, category });
    const validation = validateProductData({ name, description, price, stock, category });
    console.log('🚀🚀🚀 BACKEND Validation result:', validation);
    if (!validation.valid) {
      console.log('🚀🚀🚀 BACKEND Validation failed:', validation.errors);
      return res.status(400).json({
        message: 'Données invalides',
        errors: validation.errors,
        details: 'Vérifiez que tous les champs obligatoires sont remplis correctement'
      });
    }

    // Step 4: Process product image if provided
    console.log('🚀🚀🚀 BACKEND Step 4: Processing product image');
    let imagePath = null;
    if (image && image.includes('base64,')) {
      console.log('🚀🚀🚀 BACKEND Processing base64 image');
      imagePath = saveBase64Image(image, 'products');
      console.log('🚀🚀🚀 BACKEND Image path after processing:', imagePath);
    }

    // Step 4.1: Process additional images if provided
    console.log('🚀🚀🚀 BACKEND Step 4.1: Processing additional images');
    let additionalImagePaths = [];
    if (additionalImages && Array.isArray(additionalImages)) {
      console.log('🚀🚀🚀 BACKEND Processing additional images array:', additionalImages.length);
      for (let i = 0; i < additionalImages.length; i++) {
        const additionalImage = additionalImages[i];
        if (additionalImage && additionalImage.includes('base64,')) {
          const additionalImagePath = saveBase64Image(additionalImage, 'products');
          if (additionalImagePath) {
            additionalImagePaths.push(additionalImagePath);
          }
        }
      }
      console.log('🚀🚀🚀 BACKEND Additional image paths:', additionalImagePaths);
    }

    // Step 5: Build comprehensive variants object with all product data
    console.log('🚀🚀🚀 BACKEND Step 5: Building comprehensive variants');
    const comprehensiveVariants = {
      ...variants,
      attributes: attributes || [],
      sizes: sizes || [],
      colors: colors || [],
      brand: brand || '',
      mainImage: mainImage || imagePath,
      additionalImages: additionalImagePaths.length > 0 ? additionalImagePaths : (additionalImages || []),
      isActive: isActive !== false
      // NE PLUS inclure promotionalPrice dans variants - il sera stocké dans le champ direct promotionalPrice
    };
    console.log('🚀🚀🚀 BACKEND Comprehensive variants:', comprehensiveVariants);

    // Step 6: Prepare images array (color-image pairs)
    console.log('🚀🚀🚀 BACKEND Step 6: Preparing images array');
    let imagesToSave = [];
    if (Array.isArray(images)) {
      imagesToSave = images;
    } else if (images && typeof images === 'string') {
      try {
        imagesToSave = JSON.parse(images);
      } catch (e) {
        console.log('🚀🚀🚀 BACKEND Error parsing images JSON:', e);
        imagesToSave = [];
      }
    } else if (imagePath) {
      imagesToSave = [imagePath];
    }
    console.log('🚀🚀🚀 BACKEND Images to save:', imagesToSave);

    // Step 7: Create product linked to shop (save images as JSON)
    console.log('🚀🚀🚀 BACKEND Step 7: Inserting product into database');
    const insertData = {
      shopId,
      name: validation.validatedData.name,
      description: validation.validatedData.description,
      price: validation.validatedData.price,
      stock: validation.validatedData.stock,
      category: validation.validatedData.category,
      variants: JSON.stringify(comprehensiveVariants),
      images: JSON.stringify(imagesToSave),
      imagePath
    };
    console.log('🚀🚀🚀 BACKEND Insert data:', insertData);

    let productId;
    try {
      // Extraire le prix promotionnel pour le stocker dans le champ direct (en plus des variants)
      const directPromotionalPrice = promotionalPrice ? parseFloat(promotionalPrice) : null;
      
      const [result] = await pool.query(
        'INSERT INTO products (shop_id, name, description, price, stock, category, variants, images, image, promotionalPrice) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          shopId,
          validation.validatedData.name,
          validation.validatedData.description,
          validation.validatedData.price,
          validation.validatedData.stock,
          validation.validatedData.category,
          JSON.stringify(comprehensiveVariants),
          JSON.stringify(imagesToSave),
          imagePath,
          directPromotionalPrice
        ]
      );

      console.log('🚀🚀🚀 BACKEND Product insertion result:', result);

      // Get the product ID from the insertion result
      productId = result.insertId;
    } catch (dbError) {
      console.error('🚀🚀🚀 BACKEND Database insertion error:', dbError);
      console.error('🚀🚀🚀 BACKEND SQL Error code:', dbError.code);
      console.error('🚀🚀🚀 BACKEND SQL Error message:', dbError.message);
      return res.status(500).json({
        message: 'Erreur lors de la sauvegarde en base de données',
        details: 'Vérifiez que les données du produit sont valides'
      });
    }
    console.log('🚀🚀🚀 BACKEND Product inserted successfully with ID:', productId);

    // Step 8: Return created product (include images field)
    console.log('🚀🚀🚀 BACKEND Step 8: Returning success response');
    res.status(201).json({
      message: 'Produit créé avec succès',
      product: {
        id: productId,
        shop_id: shopId,
        shop_name: shop.name,
        name: validation.validatedData.name,
        description: validation.validatedData.description,
        price: validation.validatedData.price,
        stock: validation.validatedData.stock,
        category: validation.validatedData.category,
        variants: comprehensiveVariants,
        attributes: attributes || [],
        sizes: sizes || [],
        colors: colors || [],
        brand: brand || '',
        mainImage: mainImage || imagePath,
        images: imagesToSave,
        isActive: isActive !== false,
        image: imagePath,
        created_at: new Date()
      }
    });
  } catch (error) {
    console.error('🚀🚀🚀 BACKEND Create product error:', error);
    console.error('🚀🚀🚀 BACKEND Error stack:', error.stack);
    res.status(500).json({ message: 'Erreur serveur lors de la création du produit' });
  }
};

// Get shop's products
const getProducts = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId } = req.params;
    const { category, page = 1, limit = 10, search } = req.query;
    const offset = (page - 1) * limit;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    let query = 'SELECT * FROM products WHERE shop_id = ?';
    const params = [shopId];

    // Add filters
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }

    if (search) {
      query += ' AND (name LIKE ? OR description LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm);
    }

    // Add pagination
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    // Execute queries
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
    });

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM products WHERE shop_id = ?';
    const countParams = [shopId];
    
    if (category) {
      countQuery += ' AND category = ?';
      countParams.push(category);
    }
    
    if (search) {
      countQuery += ' AND (name LIKE ? OR description LIKE ?)';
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

// Get product details
const getProductById = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId, productId } = req.params;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    const [products] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND shop_id = ?',
      [productId, shopId]
    );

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

// Update product price and stock dynamically
const updateProductPriceStock = async (req, res) => {
  console.log('🚀🚀🚀 BACKEND updateProductPriceStock START');
  try {
    const sellerId = req.user.id;
    const { shopId, productId } = req.params;
    const { price, stock, promotionalPrice, originalPrice, isOnSale, inStock } = req.body;

    console.log('🚀🚀🚀 BACKEND UpdatePriceStock - Input:', { sellerId, shopId, productId, price, stock, promotionalPrice, originalPrice });

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Check if product exists and belongs to shop
    const [products] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND shop_id = ?',
      [productId, shopId]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = products[0];

    // Parse current variants to preserve other data
    let currentVariants = {};
    if (product.variants && typeof product.variants === 'string') {
      try {
        currentVariants = JSON.parse(product.variants);
      } catch (e) {
        console.error('Error parsing product variants:', e);
        currentVariants = {};
      }
    }

    // Update only the price and stock related fields
    const updatedVariants = {
      ...currentVariants,
      // Update price fields (store as raw numbers)
      price: price ? parseFloat(price) : currentVariants.price,
      originalPrice: originalPrice ? parseFloat(originalPrice) : currentVariants.originalPrice,
      promotionalPrice: promotionalPrice ? parseFloat(promotionalPrice) : currentVariants.promotionalPrice,
      // Update stock
      stock: stock !== undefined ? parseInt(stock) : currentVariants.stock,
      // Update status flags
      isOnSale: isOnSale !== undefined ? isOnSale : currentVariants.isOnSale,
      inStock: inStock !== undefined ? inStock : currentVariants.inStock
    };

    console.log('🚀🚀🚀 BACKEND Updated variants for price/stock:', updatedVariants);
    console.log('🚀🚀🚀 BACKEND Updated promotionalPrice:', updatedVariants.promotionalPrice);

    // Extraire le prix promotionnel pour le stocker dans le champ direct
    const directPromotionalPrice = promotionalPrice ? parseFloat(promotionalPrice) : null;
    
    // Update product in database - inclure promotionalPrice dans le champ direct
    await pool.query(
      'UPDATE products SET price = ?, stock = ?, variants = ?, promotionalPrice = ? WHERE id = ?',
      [
        updatedVariants.price,
        updatedVariants.stock,
        JSON.stringify(updatedVariants),
        directPromotionalPrice,
        productId
      ]
    );

    console.log('🚀🚀🚀 BACKEND Price/Stock updated successfully for product:', productId);

    res.status(200).json({
      message: 'Prix et stock mis à jour avec succès',
      product: {
        id: productId,
        price: updatedVariants.price,
        stock: updatedVariants.stock,
        promotionalPrice: updatedVariants.promotionalPrice,
        originalPrice: updatedVariants.originalPrice,
        isOnSale: updatedVariants.isOnSale,
        inStock: updatedVariants.inStock
      }
    });
  } catch (error) {
    console.error('Update product price/stock error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour' });
  }
};

// Update product
const updateProduct = async (req, res) => {
  console.log('🚀🚀🚀 BACKEND updateProduct START');
  try {
    const sellerId = req.user.id;
    const { shopId, productId } = req.params;
    const {
      name,
      description,
      price,
      stock,
      category,
      variants,
      attributes,
      sizes,
      colors,
      brand,
      mainImage,
      images,
      additionalImages,
      isActive,
      image,
      promotionalPrice,
      originalPrice
    } = req.body;

    console.log('🚀🚀🚀 BACKEND UpdateProduct - Full req.body:', JSON.stringify(req.body, null, 2));
    console.log('🚀🚀🚀 BACKEND UpdateProduct - req.body keys:', Object.keys(req.body));
    console.log('🚀🚀🚀 BACKEND UpdateProduct - additionalImages exists:', !!req.body.additionalImages);
    console.log('🚀🚀🚀 BACKEND UpdateProduct - promotionalPrice:', promotionalPrice, 'originalPrice:', originalPrice);

    // Parse promotional and original prices (remove formatting if present)
    let parsedPromotionalPrice = null;
    let parsedOriginalPrice = null;

    if (promotionalPrice) {
      if (typeof promotionalPrice === 'string' && promotionalPrice.includes('F CFA')) {
        parsedPromotionalPrice = parseFloat(promotionalPrice.replace(/[^\d]/g, ''));
      } else {
        parsedPromotionalPrice = parseFloat(promotionalPrice);
      }
    }

    if (originalPrice) {
      if (typeof originalPrice === 'string' && originalPrice.includes('F CFA')) {
        parsedOriginalPrice = parseFloat(originalPrice.replace(/[^\d]/g, ''));
      } else {
        parsedOriginalPrice = parseFloat(originalPrice);
      }
    }

    console.log('🚀🚀🚀 BACKEND Parsed prices - promotionalPrice:', parsedPromotionalPrice, 'originalPrice:', parsedOriginalPrice);

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Check if product exists and belongs to shop
    const [products] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND shop_id = ?',
      [productId, shopId]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const existingProduct = products[0];

    // Parse existing variants to preserve current data
    let currentVariants = {};
    if (existingProduct.variants && typeof existingProduct.variants === 'string') {
      try {
        currentVariants = JSON.parse(existingProduct.variants);
        console.log('🚀🚀🚀 BACKEND Existing variants parsed:', currentVariants);
        console.log('🚀🚀🚀 BACKEND Existing promotionalPrice:', currentVariants.promotionalPrice);
      } catch (e) {
        console.error('Error parsing existing product variants:', e);
        currentVariants = {};
      }
    }

    // Step 4: Process product image if provided
    console.log('🚀🚀🚀 BACKEND Update Step 4: Processing product image');
    let imagePath = image; // Keep existing if not provided
    if (image && image.includes('base64,')) {
      console.log('🚀🚀🚀 BACKEND Update Processing base64 image');
      imagePath = saveBase64Image(image, 'products');
      console.log('🚀🚀🚀 BACKEND Update Image path after processing:', imagePath);
    }

    // Step 4.1: Process additional images if provided
    console.log('🚀🚀🚀 BACKEND Update Step 4.1: Processing additional images');
    let additionalImagePaths = [];
    if (additionalImages && Array.isArray(additionalImages)) {
      console.log('🚀🚀🚀 BACKEND Update Processing additional images array:', additionalImages.length);
      for (let i = 0; i < additionalImages.length; i++) {
        const additionalImage = additionalImages[i];
        if (additionalImage && additionalImage.includes('base64,')) {
          // Process new base64 images
          const additionalImagePath = saveBase64Image(additionalImage, 'products');
          if (additionalImagePath) {
            additionalImagePaths.push(additionalImagePath);
          }
        } else if (additionalImage && (additionalImage.startsWith('/uploads/') || additionalImage.startsWith('http://') || additionalImage.startsWith('https://'))) {
          // Keep existing uploaded images as-is
          additionalImagePaths.push(additionalImage);
        }
        // Skip any other invalid entries
      }
      console.log('🚀🚀🚀 BACKEND Update Additional image paths:', additionalImagePaths);
    }

    // Step 5: Build comprehensive variants object with all product data
    console.log('🚀🚀🚀 BACKEND Update Step 5: Building comprehensive variants');
    const comprehensiveVariants = {
      ...currentVariants, // Start with existing variants to preserve all data
      ...variants, // Override with provided data
      attributes: attributes || currentVariants.attributes || [],
      sizes: sizes || currentVariants.sizes || [],
      colors: colors || currentVariants.colors || [],
      brand: brand || currentVariants.brand || '',
      mainImage: mainImage || currentVariants.mainImage || imagePath,
      additionalImages: [...(currentVariants.additionalImages || []), ...additionalImagePaths],
      isActive: isActive !== false,
      // NE PLUS inclure promotionalPrice dans variants - il sera stocké dans le champ direct
      // Préserver originalPrice dans variants si nécessaire
      originalPrice: parsedOriginalPrice !== null ? parsedOriginalPrice : currentVariants.originalPrice
    };
    console.log('🚀🚀🚀 BACKEND Update Comprehensive variants:', comprehensiveVariants);

    // Step 6: Prepare images array (color-image pairs)
    console.log('🚀🚀🚀 BACKEND Update Step 6: Preparing images array');
    let imagesToSave = [];
    if (Array.isArray(images)) {
      imagesToSave = images;
    } else if (images && typeof images === 'string') {
      try {
        imagesToSave = JSON.parse(images);
      } catch (e) {
        console.log('🚀🚀🚀 BACKEND Update Error parsing images JSON:', e);
        imagesToSave = [];
      }
    } else if (imagePath) {
      imagesToSave = [imagePath];
    }
    console.log('🚀🚀🚀 BACKEND Update Images to save:', imagesToSave);

    // Parse price and stock to ensure they are numbers
    const numericPrice = typeof price === 'string' ? parseFloat(price.replace(/[^\d.-]/g, '')) : parseFloat(price);
    const numericStock = typeof stock === 'string' ? parseInt(stock.replace(/[^\d]/g, '')) : parseInt(stock);
    
    // Extraire le prix promotionnel pour le stocker dans le champ direct (pas seulement dans variants)
    const directPromotionalPrice = parsedPromotionalPrice !== null ? parsedPromotionalPrice : null;

    // Update product (save images as JSON) - inclure promotionalPrice dans le champ direct
    await pool.query(
      'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, category = ?, variants = ?, images = ?, image = ?, promotionalPrice = ? WHERE id = ?',
      [name, description, isNaN(numericPrice) ? 0 : numericPrice, isNaN(numericStock) ? 0 : numericStock, category, JSON.stringify(comprehensiveVariants), JSON.stringify(imagesToSave), imagePath, directPromotionalPrice, productId]
    );

    res.status(200).json({
      message: 'Product updated successfully',
      images: imagesToSave,
      additionalImages: additionalImagePaths
    });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete product
const deleteProduct = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId, productId } = req.params;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Check if product exists and belongs to shop
    const [products] = await pool.query(
      'SELECT * FROM products WHERE id = ? AND shop_id = ?',
      [productId, shopId]
    );

    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const product = products[0];

    // Check if product has variants (stored as JSON object)
    let hasVariants = false;
    if (product.variants) {
      try {
        const variantsData = typeof product.variants === 'string'
          ? JSON.parse(product.variants)
          : product.variants;

        hasVariants = (variantsData.sizes && variantsData.sizes.length > 0) ||
                     (variantsData.colors && variantsData.colors.length > 0) ||
                     (variantsData.attributes && variantsData.attributes.length > 0) ||
                     (variantsData.additionalImages && variantsData.additionalImages.length > 0);
      } catch (e) {
        console.error('Error parsing product variants:', e);
      }
    }

    // Check if product is referenced in any orders or carts
    const [orderItems] = await pool.query(
      'SELECT COUNT(*) as count FROM order_items WHERE product_id = ?',
      [productId]
    );

    const [cartItems] = await pool.query(
      'SELECT COUNT(*) as count FROM cart_items WHERE product_id = ?',
      [productId]
    );

    const hasOrders = orderItems[0].count > 0;
    const hasCartItems = cartItems[0].count > 0;

    if (hasOrders) {
      return res.status(400).json({
        message: 'Impossible de supprimer ce produit car il a déjà été commandé. Vous pouvez le marquer comme indisponible à la place.',
        reason: 'product_has_orders'
      });
    }

    if (hasCartItems) {
      return res.status(400).json({
        message: 'Impossible de supprimer ce produit car il est dans le panier d\'un ou plusieurs clients. Veuillez attendre qu\'ils finalisent ou annulent leur commande.',
        reason: 'product_in_carts'
      });
    }

    // If product has variants, log this information
    if (hasVariants) {
      console.log(`Deleting product ${productId} with variants:`, product.variants);
    }

    // Delete product (this will cascade delete related records due to foreign key constraints)
    await pool.query('DELETE FROM products WHERE id = ?', [productId]);

    res.status(200).json({
      message: hasVariants
        ? 'Produit avec variantes supprimé avec succès'
        : 'Produit supprimé avec succès',
      deletedVariants: hasVariants
    });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la suppression' });
  }
};

// Get shop's orders
const getOrders = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId } = req.params;
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // ✅ NOUVEAU: Requête modifiée pour inclure les commandes multi-boutiques
    // Le vendeur voit TOUTES les commandes contenant au moins un produit de SA boutique
    let query = `
      SELECT DISTINCT o.*, u.full_name as buyer_name, u.phone_number as buyer_phone
      FROM orders o
      JOIN users u ON o.buyer_id = u.id
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      WHERE p.shop_id = ?
    `;
    const params = [shopId];

    if (status) {
      query += ' AND o.status = ?';
      params.push(status);
    }

    query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [orders] = await pool.query(query, params);

    // ✅ NOUVEAU: Get order items avec filtrage pour ne montrer que les produits de SA boutique
    for (const order of orders) {
      const [orderItems] = await pool.query(`
        SELECT oi.*, p.name, p.image, p.shop_id
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ? AND p.shop_id = ?
      `, [order.id, shopId]);
      
      // Map les items pour avoir la bonne structure
      order.items = orderItems.map(item => ({
        id: item.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price,
        name: item.name,
        image: item.image
      }));
      
      // ✅ NOUVEAU: Calculer le montant spécifique à cette boutique
      const shopSubtotal = orderItems.reduce((sum, item) => {
        return sum + (parseFloat(item.quantity) * parseFloat(item.price));
      }, 0);
      
      // Indiquer si c'est une commande multi-boutiques
      const [allShops] = await pool.query(`
        SELECT DISTINCT p.shop_id 
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [order.id]);
      
      order.is_multi_shop = allShops.length > 1;
      order.total_shops = allShops.length;
      
      // ✅ NOUVEAU: Si commande multi-boutiques, calculer la commission de livraison proportionnelle
      if (order.is_multi_shop) {
        const shopDeliveryCommission = (order.delivery_commission || 0) / allShops.length;
        order.shop_subtotal = shopSubtotal; // Sous-total de la boutique
        order.shop_delivery_commission = shopDeliveryCommission; // Commission de livraison de la boutique
        order.shop_total = shopSubtotal + shopDeliveryCommission; // Total de la boutique
        order.original_total = order.total; // Garder le total original pour référence
        
        console.log(`📦 Commande #${order.id} (multi-boutiques) - Boutique ${shopId}:`);
        console.log(`   - Sous-total boutique: ${shopSubtotal} FCFA`);
        console.log(`   - Commission livraison boutique: ${shopDeliveryCommission} FCFA`);
        console.log(`   - Total boutique: ${order.shop_total} FCFA`);
        console.log(`   - Total commande complète: ${order.total} FCFA`);
      } else {
        // Commande mono-boutique: le total reste le même
        order.shop_subtotal = shopSubtotal;
        order.shop_delivery_commission = order.delivery_commission || 0;
        order.shop_total = shopSubtotal + (order.delivery_commission || 0); // Calcul correct pour cohérence
        order.original_total = order.total;
      }
    }

    // ✅ NOUVEAU: Get total count for pagination - compter les commandes contenant des produits de cette boutique
    let countQuery = `
      SELECT COUNT(DISTINCT o.id) as total 
      FROM orders o
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      WHERE p.shop_id = ?
    `;
    const countParams = [shopId];
    
    if (status) {
      countQuery += ' AND o.status = ?';
      countParams.push(status);
    }
    
    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;

    res.status(200).json({
      orders,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get order details
const getOrderById = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId, orderId } = req.params;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // ✅ NOUVEAU: Vérifier que la commande contient au moins un produit de cette boutique
    const [orders] = await pool.query(`
      SELECT DISTINCT o.*, u.full_name as buyer_name, u.phone_number as buyer_phone, u.email as buyer_email
      FROM orders o
      JOIN users u ON o.buyer_id = u.id
      JOIN order_items oi ON o.id = oi.order_id
      JOIN products p ON oi.product_id = p.id
      WHERE o.id = ? AND p.shop_id = ?
    `, [orderId, shopId]);

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found or does not contain products from your shop' });
    }

    const order = orders[0];

    // ✅ NOUVEAU: Get order items - seulement les produits de SA boutique
    const [orderItems] = await pool.query(`
      SELECT oi.*, p.name, p.image, p.shop_id
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ? AND p.shop_id = ?
    `, [orderId, shopId]);

    // Map les items pour avoir la bonne structure
    order.items = orderItems.map(item => ({
      id: item.id,
      product_id: item.product_id,
      quantity: item.quantity,
      price: item.price,
      name: item.name,
      image: item.image
    }));
    
    // ✅ NOUVEAU: Indiquer si c'est une commande multi-boutiques
    const [allShops] = await pool.query(`
      SELECT DISTINCT p.shop_id, s.name as shop_name 
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      WHERE oi.order_id = ?
    `, [orderId]);
    
    order.is_multi_shop = allShops.length > 1;
    order.total_shops = allShops.length;
    if (order.is_multi_shop) {
      order.all_shops = allShops;
    }

    res.status(200).json({ order });
  } catch (error) {
    console.error('Get order by ID error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update order status
const updateOrderStatus = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId, orderId } = req.params;
    const { status } = req.body;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Check if order exists and belongs to shop
    const [orders] = await pool.query(
      'SELECT * FROM orders WHERE id = ? AND shop_id = ?',
      [orderId, shopId]
    );

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Update order status
    await pool.query(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, orderId]
    );

    res.status(200).json({ message: 'Order status updated successfully' });
  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get shop statistics
const getShopStats = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId } = req.params;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Get product count
    const [productCount] = await pool.query(
      'SELECT COUNT(*) as count FROM products WHERE shop_id = ?',
      [shopId]
    );

    // Get order count by status
    const [orderStats] = await pool.query(`
      SELECT status, COUNT(*) as count
      FROM orders
      WHERE shop_id = ?
      GROUP BY status
    `, [shopId]);

    // Get total sales
    const [salesResult] = await pool.query(
      'SELECT SUM(total) as total_sales FROM orders WHERE shop_id = ? AND status IN ("paid", "shipped", "delivered")',
      [shopId]
    );

    // Get monthly sales for the current year
    const [monthlySales] = await pool.query(`
      SELECT MONTH(created_at) as month, SUM(total) as sales
      FROM orders
      WHERE shop_id = ? AND status IN ("paid", "shipped", "delivered") AND YEAR(created_at) = YEAR(CURDATE())
      GROUP BY MONTH(created_at)
      ORDER BY month
    `, [shopId]);

    // Get top selling products
    const [topProducts] = await pool.query(`
      SELECT p.id, p.name, SUM(oi.quantity) as total_sold
      FROM products p
      JOIN order_items oi ON p.id = oi.product_id
      JOIN orders o ON oi.order_id = o.id
      WHERE p.shop_id = ? AND o.status IN ("paid", "shipped", "delivered")
      GROUP BY p.id, p.name
      ORDER BY total_sold DESC
      LIMIT 5
    `, [shopId]);

    res.status(200).json({
      stats: {
        product_count: productCount[0].count,
        order_stats: orderStats,
        total_sales: salesResult[0].total_sales || 0,
        monthly_sales: monthlySales,
        top_products: topProducts
      }
    });
  } catch (error) {
    console.error('Get shop stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get shop categories
const getShopCategories = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { shopId } = req.params;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [shopId, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Shop not found' });
    }

    // Get unique categories
    const [categories] = await pool.query(
      'SELECT DISTINCT category FROM products WHERE shop_id = ? AND category IS NOT NULL ORDER BY category',
      [shopId]
    );

    res.status(200).json({ 
      categories: categories.map(c => c.category) 
    });
  } catch (error) {
    console.error('Get shop categories error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete shop
const deleteShop = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { id } = req.params;

    // Check if shop exists and belongs to seller
    const [shops] = await pool.query(
      'SELECT * FROM shops WHERE id = ? AND seller_id = ?',
      [id, sellerId]
    );

    if (shops.length === 0) {
      return res.status(404).json({ message: 'Boutique non trouvée ou vous n\'avez pas les droits d\'accès' });
    }

    const shop = shops[0];

    // Start transaction for safe deletion
    await pool.query('START TRANSACTION');

    try {
      // Delete all order items associated with this shop's products
      await pool.query(`
        DELETE oi FROM order_items oi
        INNER JOIN products p ON oi.product_id = p.id
        WHERE p.shop_id = ?
      `, [id]);

      // Delete all orders associated with this shop
      await pool.query('DELETE FROM orders WHERE shop_id = ?', [id]);

      // Delete all products in this shop
      await pool.query('DELETE FROM products WHERE shop_id = ?', [id]);

      // Finally, delete the shop itself
      await pool.query('DELETE FROM shops WHERE id = ?', [id]);

      // Commit transaction
      await pool.query('COMMIT');

      console.log(`Shop ${shop.name} (ID: ${id}) and all associated data deleted successfully`);

      res.status(200).json({
        message: 'Boutique supprimée avec succès',
        deletedShop: {
          id: shop.id,
          name: shop.name
        }
      });
    } catch (deleteError) {
      // Rollback on error
      await pool.query('ROLLBACK');
      throw deleteError;
    }

  } catch (error) {
    console.error('Delete shop error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la suppression' });
  }
};

// Get seller profile
const getSellerProfile = async (req, res) => {
  try {
    const sellerId = req.user.id;

    const [users] = await pool.query(
      'SELECT id, full_name, email, phone_number, avatar, created_at FROM users WHERE id = ?',
      [sellerId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'Seller not found' });
    }

    const user = users[0];

    // Get seller's business information from shops
    const [shops] = await pool.query(
      'SELECT name as businessName, description as businessDescription, address, phone, email FROM shops WHERE seller_id = ? AND is_active = 1 LIMIT 1',
      [sellerId]
    );

    const profile = {
      firstName: user.full_name ? user.full_name.split(' ')[0] : '',
      lastName: user.full_name ? user.full_name.split(' ').slice(1).join(' ') : '',
      email: user.email,
      phone: user.phone_number || '',
      address: shops.length > 0 ? shops[0].address || '' : '',
      city: '',
      country: 'Côte d\'Ivoire',
      avatar: user.avatar || '',
      businessName: shops.length > 0 ? shops[0].businessName || '' : '',
      businessType: '',
      businessRegistration: '',
      taxId: '',
      verificationStatus: 'verified',
      walletBalance: 0,
      totalSales: 0
    };

    res.status(200).json({ profile });
  } catch (error) {
    console.error('Get seller profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update seller profile
const updateSellerProfile = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const {
      firstName,
      lastName,
      email,
      phone,
      address,
      city,
      country,
      businessName,
      businessType,
      businessRegistration,
      taxId
    } = req.body;

    // Update user information
    const fullName = `${firstName} ${lastName}`.trim();
    await pool.query(
      'UPDATE users SET full_name = ?, email = ?, phone_number = ? WHERE id = ?',
      [fullName, email, phone, sellerId]
    );

    // Update or create shop with business information
    const [existingShops] = await pool.query(
      'SELECT id FROM shops WHERE seller_id = ? AND is_active = 1 LIMIT 1',
      [sellerId]
    );

    if (existingShops.length > 0) {
      // Update existing shop
      await pool.query(
        'UPDATE shops SET address = ? WHERE seller_id = ? AND is_active = 1',
        [address, sellerId]
      );
    } else if (businessName) {
      // Create new shop if business name is provided
      await pool.query(
        'INSERT INTO shops (seller_id, name, address, is_active) VALUES (?, ?, ?, 1)',
        [sellerId, businessName, address]
      );
    }

    res.status(200).json({ message: 'Profil mis à jour avec succès' });
  } catch (error) {
    console.error('Update seller profile error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour' });
  }
};

// Upload seller avatar
const uploadSellerAvatar = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { avatar } = req.body;

    if (!avatar || !avatar.includes('base64,')) {
      return res.status(400).json({ message: 'Image invalide' });
    }

    // Save avatar image
    const avatarPath = saveBase64Image(avatar, 'avatars');

    if (!avatarPath) {
      return res.status(400).json({ message: 'Erreur lors du traitement de l\'image' });
    }

    // Update user avatar
    await pool.query(
      'UPDATE users SET avatar = ? WHERE id = ?',
      [avatarPath, sellerId]
    );

    res.status(200).json({
      message: 'Photo de profil mise à jour avec succès',
      avatar: avatarPath
    });
  } catch (error) {
    console.error('Upload seller avatar error:', error);
    res.status(500).json({ message: 'Erreur serveur lors du téléchargement' });
  }
};

// Get seller wallet dashboard (Amazon-style)
const getSellerWallet = async (req, res) => {
  try {
    const sellerId = req.user.id;

    // Get wallet balance
    const [walletBalances] = await pool.query(
      'SELECT * FROM wallet_balances WHERE user_id = ?',
      [sellerId]
    );

    // If no wallet exists, create one
    let wallet = walletBalances[0];
    if (!wallet) {
      await pool.query(
        'INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency) VALUES (?, 0, 0, 0, ?)',
        [sellerId, 'XAF']
      );
      wallet = {
        balance: 0,
        available_balance: 0,
        pending_balance: 0,
        currency: 'XAF'
      };
    }

    // Get recent transactions (last 10)
    const [transactions] = await pool.query(
      'SELECT * FROM wallet_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
      [sellerId]
    );

    // Get transaction summary for current month
    const [monthlySummary] = await pool.query(`
      SELECT
        SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE 0 END) as total_credits,
        SUM(CASE WHEN transaction_type = 'debit' THEN amount ELSE 0 END) as total_debits,
        SUM(CASE WHEN transaction_type = 'withdrawal' THEN amount ELSE 0 END) as total_withdrawals,
        SUM(CASE WHEN transaction_type = 'commission' THEN amount ELSE 0 END) as total_commissions,
        COUNT(*) as transaction_count
      FROM wallet_transactions
      WHERE user_id = ? AND MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())
    `, [sellerId]);

    const summary = monthlySummary[0] || {
      total_credits: 0,
      total_debits: 0,
      total_withdrawals: 0,
      total_commissions: 0,
      transaction_count: 0
    };

    res.status(200).json({
      wallet: {
        balance: parseFloat(wallet.balance),
        available_balance: parseFloat(wallet.available_balance),
        pending_balance: parseFloat(wallet.pending_balance),
        currency: wallet.currency,
        last_updated: wallet.updated_at
      },
      recent_transactions: transactions.map(tx => ({
        id: tx.id,
        type: tx.transaction_type,
        amount: parseFloat(tx.amount),
        description: tx.description,
        status: tx.status,
        payment_method: tx.payment_method,
        created_at: tx.created_at,
        balance_after: parseFloat(tx.balance_after)
      })),
      monthly_summary: {
        credits: parseFloat(summary.total_credits || 0),
        debits: parseFloat(summary.total_debits || 0),
        withdrawals: parseFloat(summary.total_withdrawals || 0),
        commissions: parseFloat(summary.total_commissions || 0),
        transaction_count: summary.transaction_count || 0
      }
    });
  } catch (error) {
    console.error('Get seller wallet error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la récupération du portefeuille' });
  }
};

// Process seller withdrawal (Amazon-style wallet)
const processSellerWithdrawal = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Montant invalide' });
    }

    // Get wallet balance
    const [walletBalances] = await pool.query(
      'SELECT * FROM wallet_balances WHERE user_id = ?',
      [sellerId]
    );

    if (walletBalances.length === 0) {
      return res.status(404).json({ message: 'Portefeuille non trouvé' });
    }

    const wallet = walletBalances[0];
    const availableBalance = parseFloat(wallet.available_balance);

    if (availableBalance < amount) {
      return res.status(400).json({
        message: 'Solde disponible insuffisant',
        available_balance: availableBalance
      });
    }

    // Get withdrawal commission from database
    const [commissionSettings] = await pool.query(
      'SELECT value FROM commission_settings WHERE type = ?',
      ['withdrawal_percentage']
    );

    const commissionRate = commissionSettings.length > 0 ? commissionSettings[0].value / 100 : 0.10; // Default 10% if not found
    const commission = amount * commissionRate;
    const finalAmount = amount - commission;

    // Generate transaction reference
    const referenceId = `WD_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Start transaction
    await pool.query('START TRANSACTION');

    try {
      // Update wallet balance
      const newBalance = parseFloat(wallet.balance) - amount;
      const newAvailableBalance = availableBalance - amount;

      await pool.query(
        'UPDATE wallet_balances SET balance = ?, available_balance = ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ?',
        [newBalance, newAvailableBalance, sellerId]
      );

      // Record withdrawal transaction
      await pool.query(
        'INSERT INTO wallet_transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method, metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          sellerId,
          'withdrawal',
          amount,
          newBalance,
          `Retrait de ${amount} FCFA`,
          referenceId,
          'completed',
          'MTN Mobile Money',
          JSON.stringify({
            commission: commission,
            commission_rate: commissionRate * 100,
            final_amount: finalAmount,
            bank_account: 'MTN Mobile Money'
          })
        ]
      );

      // Record commission transaction if applicable
      if (commission > 0) {
        await pool.query(
          'INSERT INTO wallet_transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          [
            sellerId,
            'commission',
            commission,
            newBalance,
            `Commission de retrait ${commissionRate * 100}%`,
            `COMM_${referenceId}`,
            'completed',
            'MTN Mobile Money'
          ]
        );
      }

      await pool.query('COMMIT');

      res.status(200).json({
        message: `Retrait réussi: ${finalAmount} FCFA envoyé à votre compte MTN Mobile Money`,
        transaction: {
          reference_id: referenceId,
          amount: amount,
          commission: commission,
          commission_rate: commissionRate * 100,
          final_amount: finalAmount,
          status: 'completed'
        },
        wallet_balance: {
          balance: newBalance,
          available_balance: newAvailableBalance
        }
      });
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Process seller withdrawal error:', error);
    res.status(500).json({ message: 'Erreur serveur lors du retrait' });
  }
};

// Mettre à jour les informations bancaires du vendeur
const updateSellerBankAccount = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { bank_provider, bank_account } = req.body;

    // Validation des données
    if (!bank_provider || !bank_account) {
      return res.status(400).json({
        message: 'Tous les champs sont requis: fournisseur bancaire et numéro de compte'
      });
    }

    // Vérifier que le fournisseur est supporté
    const supportedProviders = ['mtn_money'];
    if (!supportedProviders.includes(bank_provider)) {
      return res.status(400).json({
        message: 'Fournisseur bancaire non supporté'
      });
    }

    // Importer la fonction de validation
    const { validatePhoneNumber } = require('../services/bankIntegrationService');

    // Valider le numéro de téléphone
    if (!validatePhoneNumber(bank_account, bank_provider)) {
      return res.status(400).json({
        message: 'Numéro de téléphone invalide pour ce fournisseur bancaire'
      });
    }

    // Mettre à jour les informations bancaires
    await pool.query(
      'UPDATE users SET bank_provider = ?, bank_account = ?, bank_verified = ? WHERE id = ?',
      [bank_provider, bank_account, false, sellerId] // Non vérifié par défaut
    );

    res.status(200).json({
      message: 'Informations bancaires mises à jour avec succès. Veuillez vérifier votre compte.',
      bankAccount: {
        provider: bank_provider,
        account: bank_account,
        verified: false
      }
    });
  } catch (error) {
    console.error('Erreur lors de la mise à jour des informations bancaires:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la mise à jour' });
  }
};

// Obtenir les informations bancaires du vendeur
const getSellerBankAccount = async (req, res) => {
  try {
    const sellerId = req.user.id;

    const [users] = await pool.query(
      'SELECT bank_provider, bank_account, bank_verified FROM users WHERE id = ?',
      [sellerId]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'Vendeur non trouvé' });
    }

    const user = users[0];

    res.status(200).json({
      bankAccount: {
        provider: user.bank_provider,
        account: user.bank_account,
        verified: user.bank_verified
      }
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des informations bancaires:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// Vérifier le compte bancaire (simulation)
const verifySellerBankAccount = async (req, res) => {
  try {
    const sellerId = req.user.id;

    // Vérifier que le compte existe
    const [users] = await pool.query(
      'SELECT bank_provider, bank_account FROM users WHERE id = ?',
      [sellerId]
    );

    if (users.length === 0 || !users[0].bank_provider || !users[0].bank_account) {
      return res.status(400).json({
        message: 'Aucun compte bancaire configuré'
      });
    }

    // Dans une vraie implémentation, vous feriez une petite transaction de test
    // Pour l'instant, nous simulons la vérification
    await pool.query(
      'UPDATE users SET bank_verified = ? WHERE id = ?',
      [true, sellerId]
    );

    res.status(200).json({
      message: 'Compte bancaire vérifié avec succès',
      verified: true
    });
  } catch (error) {
    console.error('Erreur lors de la vérification du compte bancaire:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la vérification' });
  }
};

// Get seller wallet transactions history
const getWalletTransactions = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { page = 1, limit = 20, type, status, start_date, end_date } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM wallet_transactions WHERE user_id = ?';
    const params = [sellerId];

    // Add filters
    if (type) {
      query += ' AND transaction_type = ?';
      params.push(type);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }

    if (start_date) {
      query += ' AND DATE(created_at) >= ?';
      params.push(start_date);
    }

    if (end_date) {
      query += ' AND DATE(created_at) <= ?';
      params.push(end_date);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [transactions] = await pool.query(query, params);

    // Get total count for pagination
    let countQuery = 'SELECT COUNT(*) as total FROM wallet_transactions WHERE user_id = ?';
    const countParams = [sellerId];

    if (type) {
      countQuery += ' AND transaction_type = ?';
      countParams.push(type);
    }

    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(status);
    }

    if (start_date) {
      countQuery += ' AND DATE(created_at) >= ?';
      countParams.push(start_date);
    }

    if (end_date) {
      countQuery += ' AND DATE(created_at) <= ?';
      countParams.push(end_date);
    }

    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;

    res.status(200).json({
      transactions: transactions.map(tx => ({
        id: tx.id,
        type: tx.transaction_type,
        amount: parseFloat(tx.amount),
        balance_after: parseFloat(tx.balance_after),
        description: tx.description,
        reference_id: tx.reference_id,
        status: tx.status,
        payment_method: tx.payment_method,
        metadata: tx.metadata ? JSON.parse(tx.metadata) : null,
        created_at: tx.created_at
      })),
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get wallet transactions error:', error);
    res.status(500).json({ message: 'Erreur serveur lors de la récupération des transactions' });
  }
};

// Get seller's clients (buyers who have ordered from seller's shops)
const getSellerClients = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { page = 1, limit = 50, search = '' } = req.query;

    console.log('🔍 DEBUG: getSellerClients called with sellerId:', sellerId, 'page:', page, 'limit:', limit, 'search:', search);

    // Get all shops for this seller
    console.log('🔍 DEBUG: Getting shops for seller');
    const [shops] = await pool.query(
      'SELECT id, name FROM shops WHERE seller_id = ?',
      [sellerId]
    );

    console.log('🔍 DEBUG: Shops found:', shops.length);

    if (shops.length === 0) {
      console.log('🔍 DEBUG: No shops found, returning empty result');
      return res.json({
        success: true,
        data: [],
        pagination: {
          total: 0,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: 0
        }
      });
    }

    const shopIds = shops.map(shop => shop.id);
    const offset = (parseInt(page) - 1) * parseInt(limit);

    console.log('🔍 DEBUG: Shop IDs:', shopIds);

    // Build search condition
    let searchCondition = '';
    let searchParams = [];
    if (search) {
      searchCondition = 'AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ?)';
      searchParams = [`%${search}%`, `%${search}%`, `%${search}%`];
    }

    console.log('🔍 DEBUG: Search condition:', searchCondition, 'Search params:', searchParams);

    // Get clients with their order statistics
    console.log('🔍 DEBUG: Executing main clients query');
    const queryParams = [...shopIds, ...shopIds, ...searchParams, parseInt(limit), offset];
    console.log('🔍 DEBUG: Query params:', queryParams);

    const [clients] = await pool.query(`
      SELECT
        u.id,
        u.full_name as name,
        u.email,
        u.phone_number as phone,
        u.avatar,
        u.created_at as registration_date,
        COUNT(DISTINCT o.id) as total_orders,
        SUM(CASE WHEN o.status IN ('paid', 'delivered') THEN o.total ELSE 0 END) as total_spent,
        MAX(o.created_at) as last_order_date,
        GROUP_CONCAT(DISTINCT s.name) as shops_ordered_from,
        AVG(CASE WHEN r.rating IS NOT NULL THEN r.rating ELSE 0 END) as average_rating
      FROM users u
      INNER JOIN orders o ON u.id = o.buyer_id
      INNER JOIN shops s ON o.shop_id = s.id
      LEFT JOIN reviews r ON u.id = r.buyer_id AND r.product_id IN (
        SELECT p.id FROM products p WHERE p.shop_id IN (${shopIds.map(() => '?').join(',')})
      )
      WHERE s.id IN (${shopIds.map(() => '?').join(',')})
      ${searchCondition}
      GROUP BY u.id, u.full_name, u.email, u.phone_number, u.avatar, u.created_at
      ORDER BY total_spent DESC, total_orders DESC
      LIMIT ? OFFSET ?
    `, queryParams);

    console.log('🔍 DEBUG: Main query executed successfully, clients found:', clients.length);

    // Get total count for pagination
    console.log('🔍 DEBUG: Executing count query');
    const countQueryParams = [...shopIds, ...searchParams];
    console.log('🔍 DEBUG: Count query params:', countQueryParams);

    const [countResult] = await pool.query(`
      SELECT COUNT(DISTINCT u.id) as total
      FROM users u
      INNER JOIN orders o ON u.id = o.buyer_id
      INNER JOIN shops s ON o.shop_id = s.id
      WHERE s.id IN (${shopIds.map(() => '?').join(',')})
      ${searchCondition}
    `, countQueryParams);

    console.log('🔍 DEBUG: Count query executed successfully, total:', countResult[0].total);

    const total = countResult[0].total;
    const totalPages = Math.ceil(total / parseInt(limit));

    // Format client data
    console.log('🔍 DEBUG: Formatting client data for', clients.length, 'clients');
    const formattedClients = await Promise.all(clients.map(async (client) => {
      console.log('🔍 DEBUG: Processing client:', client.id, client.name);

      // Calculate client status based on orders and spending
      let status = 'Nouveau';
      if (client.total_orders >= 20 || actualTotalSpent >= 400000) {
        status = 'Champion';
      } else if (client.total_orders >= 10 || actualTotalSpent >= 200000) {
        status = 'VIP';
      } else if (client.total_orders >= 5) {
        status = 'Régulier';
      }

      // Calculate risk level based on last order date
      const lastOrderDate = new Date(client.last_order_date);
      const daysSinceLastOrder = Math.floor((Date.now() - lastOrderDate.getTime()) / (1000 * 60 * 60 * 24));
      let riskLevel = 'Low';
      if (daysSinceLastOrder > 90) {
        riskLevel = 'High';
      } else if (daysSinceLastOrder > 30) {
        riskLevel = 'Medium';
      }

      // Format total spent - utiliser le total réel des commandes (pas le total_spent de la requête)
      // Le total_spent de la requête est incorrect car il ne calcule que les commandes payées/livrées
      // Nous devons recalculer le total réel des commandes pour ce client
      let actualTotalSpent = 0;
      try {
        console.log('🔍 DEBUG: Calculating actual total spent for client:', client.id);
        const [clientOrders] = await pool.query(`
          SELECT SUM(o.total) as total_spent
          FROM orders o
          INNER JOIN shops s ON o.shop_id = s.id
          WHERE o.buyer_id = ? AND s.id IN (${shopIds.map(() => '?').join(',')})
        `, [client.id, ...shopIds]);
        actualTotalSpent = clientOrders[0]?.total_spent || 0;
        console.log('🔍 DEBUG: Actual total spent for client', client.id, ':', actualTotalSpent);
      } catch (error) {
        console.error('Error calculating actual total spent for client:', client.id, error);
        actualTotalSpent = 0;
      }

      const totalSpentFormatted = actualTotalSpent
        ? `${parseInt(actualTotalSpent).toLocaleString()} F CFA`
        : '0 F CFA';

      return {
        id: client.id,
        name: client.name,
        email: client.email,
        phone: client.phone || 'Non renseigné',
        location: 'République du Congo', // Default location
        status,
        avatar: client.avatar || '',
        lastPurchase: daysSinceLastOrder === 0 ? 'Aujourd\'hui' : 
                     daysSinceLastOrder === 1 ? 'Hier' :
                     daysSinceLastOrder < 7 ? `${daysSinceLastOrder} jours` :
                     daysSinceLastOrder < 30 ? `${Math.floor(daysSinceLastOrder / 7)} semaines` :
                     `${Math.floor(daysSinceLastOrder / 30)} mois`,
        totalOrders: client.total_orders,
        totalSpent: totalSpentFormatted,
        preferredStore: client.shops_ordered_from.split(',')[0], // First shop they ordered from
        rating: client.average_rating || 0,
        satisfactionScore: Math.round((client.average_rating || 0) * 20), // Convert to percentage
        retentionRate: Math.min(100, Math.round((client.total_orders / Math.max(1, Math.floor((Date.now() - new Date(client.registration_date).getTime()) / (1000 * 60 * 60 * 24 * 30)))) * 10)),
        lifetimeValue: totalSpentFormatted,
        lastActivity: client.last_order_date ? 
          Math.floor((Date.now() - new Date(client.last_order_date).getTime()) / (1000 * 60 * 60)) + ' heures' : 
          'Jamais',
        preferredCategories: [], // Could be calculated from order items
        loyaltyPoints: Math.floor(actualTotalSpent / 1000), // 1 point per 1000 F CFA
        isPrime: client.total_orders >= 10, // Prime status based on orders
        riskLevel,
        nextBestAction: riskLevel === 'High' ? 'Relance personnalisée' :
                       status === 'Champion' ? 'Proposer des produits premium' :
                       'Offrir un abonnement Prime',
        testimonials: [], // Could be fetched from reviews
        referralCount: 0 // Could be calculated from referrals
      };
    }));

    console.log('🔍 DEBUG: Returning response with', formattedClients.length, 'formatted clients');
    res.json({
      success: true,
      data: formattedClients,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages
      }
    });

  } catch (error) {
    console.error('🔍 DEBUG: Get seller clients error:', error);
    console.error('🔍 DEBUG: Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des clients'
    });
  }
};

// Verify seller password
const verifyPassword = async (req, res) => {
  try {
    const sellerId = req.user.id;
    const { password } = req.body;

    console.log('🔐 Vérification du mot de passe pour le vendeur:', sellerId);

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe est requis'
      });
    }

    // Get seller password hash from database
    // Note: User is already verified as a seller by the isSeller middleware
    const [users] = await pool.query(
      'SELECT id, password_hash FROM users WHERE id = ?',
      [sellerId]
    );

    console.log('👤 Utilisateur trouvé:', users.length > 0 ? 'Oui' : 'Non');

    if (!users || users.length === 0) {
      console.log('❌ Utilisateur non trouvé dans la base de données');
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé'
      });
    }

    const user = users[0];
    
    if (!user.password_hash) {
      console.log('❌ Aucun hash de mot de passe trouvé');
      return res.status(500).json({
        success: false,
        message: 'Erreur de configuration du compte'
      });
    }

    console.log('🔑 Hash trouvé, comparaison en cours...');

    // Compare password with hash
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    console.log('✅ Mot de passe valide:', isPasswordValid ? 'Oui' : 'Non');

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Mot de passe incorrect'
      });
    }

    res.json({
      success: true,
      message: 'Mot de passe vérifié avec succès'
    });

  } catch (error) {
    console.error('❌ Erreur lors de la vérification du mot de passe:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la vérification du mot de passe',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

module.exports = {
  createShop,
  getShops,
  getShopById,
  updateShop,
  deleteShop,
  createProduct,
  getProducts,
  getProductById,
  updateProduct,
  updateProductPriceStock,
  deleteProduct,
  getOrders,
  getOrderById,
  updateOrderStatus,
  getShopStats,
  getShopCategories,
  getSellerProfile,
  updateSellerProfile,
  uploadSellerAvatar,
  processSellerWithdrawal,
  updateSellerBankAccount,
  getSellerBankAccount,
  verifySellerBankAccount,
  getSellerClients,
  verifyPassword,
  getSellerWallet,
  getWalletTransactions
};