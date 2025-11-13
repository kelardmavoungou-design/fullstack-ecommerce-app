const express = require('express');
const router = express.Router();
const pool = require('../config/database');

/**
 * @swagger
 * /api/shops:
 *   get:
 *     summary: Get all active shops (public)
 *     tags: [Public]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items per page
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term for shop names
 *     responses:
 *       200:
 *         description: Shops retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 shops:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       seller_id:
 *                         type: integer
 *                       name:
 *                         type: string
 *                       description:
 *                         type: string
 *                       logo:
 *                         type: string
 *                       is_active:
 *                         type: boolean
 *                       created_at:
 *                         type: string
 *                         format: date-time
 *                       product_count:
 *                         type: integer
 *                       order_count:
 *                         type: integer
 *                       total_sales:
 *                         type: number
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     pages:
 *                       type: integer
 *       500:
 *         description: Server error
 */
router.get('/shops', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || '';
    const offset = (page - 1) * limit;

    // Build WHERE clause for search
    let whereClause = '';
    let params = [];

    if (search) {
      whereClause += ' AND s.name LIKE ?';
      params.push(`%${search}%`);
    }

    // Get total count
    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM shops s ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    // Get shops with stats
    const [shops] = await pool.query(`
      SELECT
        s.id,
        s.seller_id,
        s.name,
        s.description,
        s.logo,
        s.created_at,
        s.address,
        s.phone,
        s.email,
        s.opening_hours,
        s.facebook_url,
        s.twitter_url,
        s.instagram_url,
        s.youtube_url,
        s.footer_description,
        s.is_certified,
        s.category,
        COALESCE(p_stats.product_count, 0) as product_count,
        COALESCE(o_stats.order_count, 0) as order_count,
        COALESCE(sales_stats.total_sales, 0) as total_sales,
        COALESCE(rating_stats.avg_rating, 0) as rating
      FROM shops s
      LEFT JOIN (
        SELECT shop_id, COUNT(*) as product_count
        FROM products
        GROUP BY shop_id
      ) p_stats ON s.id = p_stats.shop_id
      LEFT JOIN (
        SELECT shop_id, COUNT(*) as order_count
        FROM orders
        GROUP BY shop_id
      ) o_stats ON s.id = o_stats.shop_id
      LEFT JOIN (
        SELECT shop_id, SUM(total) as total_sales
        FROM orders
        WHERE status IN ('paid', 'shipped', 'delivered')
        GROUP BY shop_id
      ) sales_stats ON s.id = sales_stats.shop_id
      LEFT JOIN (
        SELECT 
          p.shop_id,
          AVG(r.rating) as avg_rating
        FROM reviews r
        INNER JOIN products p ON r.product_id = p.id
        GROUP BY p.shop_id
      ) rating_stats ON s.id = rating_stats.shop_id
      ${whereClause}
      ORDER BY s.created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    // Transform data to match expected format
    const transformedShops = shops.map(shop => ({
      id: shop.id,
      seller_id: shop.seller_id,
      name: shop.name,
      description: shop.description,
      logo: shop.logo ? (shop.logo.startsWith('http') ? shop.logo : `${process.env.BACKEND_URL || 'http://localhost:4000'}${shop.logo}`) : null,
      created_at: shop.created_at,
      address: shop.address,
      phone: shop.phone,
      email: shop.email,
      opening_hours: shop.opening_hours,
      facebook_url: shop.facebook_url,
      twitter_url: shop.twitter_url,
      instagram_url: shop.instagram_url,
      youtube_url: shop.youtube_url,
      footer_description: shop.footer_description,
      is_certified: shop.is_certified || false,
      category: shop.category || null,
      product_count: shop.product_count,
      order_count: shop.order_count,
      total_sales: shop.total_sales,
      rating: shop.rating ? parseFloat(shop.rating) : 0
    }));

    const pages = Math.ceil(total / limit);

    res.json({
      shops: transformedShops,
      pagination: {
        total,
        page,
        limit,
        pages
      }
    });
  } catch (error) {
    console.error('Error fetching shops:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des boutiques'
    });
  }
});

/**
 * @swagger
 * /api/shops/{id}/ads:
 *   get:
 *     summary: Get ads for a specific shop
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Shop ID
 *     responses:
 *       200:
 *         description: Shop ads retrieved successfully
 *       404:
 *         description: Shop not found
 */
router.get('/shops/:id/ads', async (req, res) => {
  try {
    const shopId = req.params.id;
    
    // Pour l'instant, retourner un tableau vide ou des données mock
    const mockAds = [
      {
        id: 1,
        title: "Promotion Spéciale",
        image: "https://images.unsplash.com/photo-1607082349566-187342175e2f?w=400&h=300&auto=format&fit=crop&q=60",
        link: `/shop/${shopId}`,
        active: true
      }
    ];

    res.json({
      success: true,
      data: mockAds
    });
  } catch (error) {
    console.error('Error fetching shop ads:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des publicités'
    });
  }
});

/**
 * @swagger
 * /api/shops/{id}/promotions:
 *   get:
 *     summary: Get promotions for a specific shop
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Shop ID
 *     responses:
 *       200:
 *         description: Shop promotions retrieved successfully
 *       404:
 *         description: Shop not found
 */
router.get('/shops/:id/promotions', async (req, res) => {
  try {
    const shopId = req.params.id;
    
    // Données mock pour les promotions
    const mockPromotions = [
      {
        id: 1,
        title: "Réduction 20%",
        description: "Sur tous les produits électroniques",
        discount: 20,
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        image: "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400&h=300&auto=format&fit=crop&q=60"
      }
    ];

    res.json({
      success: true,
      data: mockPromotions
    });
  } catch (error) {
    console.error('Error fetching shop promotions:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des promotions'
    });
  }
});

/**
 * @swagger
 * /api/shops/{id}/bestsellers:
 *   get:
 *     summary: Get bestseller products for a specific shop
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Shop ID
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of products to return
 *     responses:
 *       200:
 *         description: Bestseller products retrieved successfully
 *       404:
 *         description: Shop not found
 */
router.get('/shops/:id/bestsellers', async (req, res) => {
  try {
    const shopId = req.params.id;
    const limit = parseInt(req.query.limit) || 10;

    // Récupérer les produits les plus vendus de la boutique
    const [products] = await pool.query(`
      SELECT 
        p.id,
        p.name,
        p.description,
        p.price,
        p.image,
        p.category,
        COALESCE(SUM(oi.quantity), 0) as total_sold
      FROM products p
      LEFT JOIN order_items oi ON p.id = oi.product_id
      LEFT JOIN orders o ON oi.order_id = o.id
      WHERE p.shop_id = ? AND o.status IN ('paid', 'shipped', 'delivered')
      GROUP BY p.id
      ORDER BY total_sold DESC
      LIMIT ?
    `, [shopId, limit]);

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error('Error fetching bestseller products:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des meilleures ventes'
    });
  }
});

/**
 * @swagger
 * /api/shops/{id}/products:
 *   get:
 *     summary: Get products for a specific shop
 *     tags: [Public]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Shop ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of products per page
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by category
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [popular, price-low, price-high, newest, rating]
 *           default: popular
 *         description: Sort products by
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in product names and descriptions
 *     responses:
 *       200:
 *         description: Products retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       name:
 *                         type: string
 *                       description:
 *                         type: string
 *                       price:
 *                         type: string
 *                       image:
 *                         type: string
 *                       category:
 *                         type: string
 *                       shop_name:
 *                         type: string
 *                       rating:
 *                         type: number
 *                       reviews_count:
 *                         type: integer
 *                       stock:
 *                         type: integer
 *                       created_at:
 *                         type: string
 *                         format: date-time
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *       404:
 *         description: Shop not found
 */
router.get('/shops/:id/products', async (req, res) => {
  try {
    const shopId = req.params.id;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const category = req.query.category;
    const sortBy = req.query.sortBy || 'popular';
    const search = req.query.search;
    const offset = (page - 1) * limit;

    // Build WHERE clause
    let whereClause = 'WHERE p.shop_id = ?';
    let params = [shopId];

    if (category) {
      whereClause += ' AND p.category = ?';
      params.push(category);
    }

    if (search) {
      whereClause += ' AND (p.name LIKE ? OR p.description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }

    // Build ORDER BY clause
    let orderBy = 'ORDER BY p.created_at DESC'; // default
    switch (sortBy) {
      case 'price-low':
        orderBy = 'ORDER BY CAST(p.price AS DECIMAL(10,2)) ASC';
        break;
      case 'price-high':
        orderBy = 'ORDER BY CAST(p.price AS DECIMAL(10,2)) DESC';
        break;
      case 'newest':
        orderBy = 'ORDER BY p.created_at DESC';
        break;
      case 'popular':
      default:
        orderBy = 'ORDER BY p.created_at DESC';
        break;
    }

    // Get total count
    const [countResult] = await pool.query(
      `SELECT COUNT(*) as total FROM products p ${whereClause}`,
      params
    );
    const total = countResult[0].total;

    // Get products with shop info
    const [products] = await pool.query(`
      SELECT
        p.id,
        p.name,
        p.description,
        p.price,
        p.promotionalPrice,
        p.variants,
        p.image,
        p.category,
        p.stock,
        p.created_at,
        s.name as shop_name,
        s.logo as shop_logo,
        s.description as shop_description,
        COALESCE(review_stats.avg_rating, 0) as rating,
        COALESCE(review_stats.reviews_count, 0) as reviews_count
      FROM products p
      LEFT JOIN shops s ON p.shop_id = s.id
      LEFT JOIN (
        SELECT 
          product_id,
          AVG(rating) as avg_rating,
          COUNT(*) as reviews_count
        FROM reviews
        GROUP BY product_id
      ) review_stats ON p.id = review_stats.product_id
      ${whereClause}
      ${orderBy}
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    // Transform products to match expected format
    const transformedProducts = products.map(product => {
      // Parser variants si c'est une chaîne JSON
      let variants = {};
      if (product.variants) {
        if (typeof product.variants === 'string') {
          try {
            variants = JSON.parse(product.variants);
          } catch (e) {
            console.warn('Invalid variants JSON for product', product.id, e);
            variants = {};
          }
        } else {
          variants = product.variants;
        }
      }

      // Déterminer les prix
      let promotionalPrice = product.promotionalPrice;
      let originalPrice = null;

      // Si pas de prix promotionnel direct, chercher dans variants (compatibilité)
      if (!promotionalPrice && variants.promotionalPrice) {
        promotionalPrice = variants.promotionalPrice;
      }

      // Déterminer le prix original
      if (promotionalPrice) {
        // Si le backend a déjà calculé originalPrice, l'utiliser (comme dans productsRoutes.js)
        // Sinon, utiliser le prix normal comme original
        originalPrice = product.price; // Le prix normal devient le prix original quand il y a une promotion
      }

      return {
        id: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
        promotionalPrice: promotionalPrice,
        originalPrice: originalPrice,
        variants: variants,
        image: product.image ? (product.image.startsWith('http') ? product.image : `${process.env.BACKEND_URL || 'http://localhost:4000'}${product.image}`) : null,
        category: product.category,
        shop_name: product.shop_name,
        shop_logo: product.shop_logo ? (product.shop_logo.startsWith('http') ? product.shop_logo : `${process.env.BACKEND_URL || 'http://localhost:4000'}${product.shop_logo}`) : null,
        shop_description: product.shop_description,
        rating: product.rating || 0,
        reviews_count: product.reviews_count,
        stock: product.stock,
        created_at: product.created_at,
        isOnSale: !!promotionalPrice
      };
    });

    const totalPages = Math.ceil(total / limit);

    res.json({
      products: transformedProducts,
      pagination: {
        total,
        page,
        limit,
        totalPages
      }
    });
  } catch (error) {
    console.error('Error fetching shop products:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération des produits de la boutique'
    });
  }
});

/**
 * @swagger
 * /api/shops/{id}/follow-status:
 *   get:
 *     summary: Get follow status for a shop (requires authentication)
 *     tags: [Public]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Shop ID
 *     responses:
 *       200:
 *         description: Follow status retrieved successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Shop not found
 */
router.get('/shops/:id/follow-status', async (req, res) => {
  try {
    const shopId = req.params.id;
    const userId = req.user?.id;

    if (!userId) {
      return res.json({
        success: true,
        data: { isFollowing: false }
      });
    }

    // Vérifier si l'utilisateur suit cette boutique
    // Pour l'instant, retourner false par défaut
    res.json({
      success: true,
      data: { isFollowing: false }
    });
  } catch (error) {
    console.error('Error fetching follow status:', error);
    res.status(500).json({
      success: false,
      error: 'Erreur lors de la récupération du statut de suivi'
    });
  }
});

module.exports = router;