const pool = require('../config/database');
const bcrypt = require('bcryptjs');

// Get dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    // Get user counts by role
    const [userCounts] = await pool.query(`
      SELECT r.name as role, COUNT(u.id) as count
      FROM users u
      JOIN roles r ON u.role_id = r.id
      GROUP BY r.name
    `);

    // Get shop counts
    const [shopCounts] = await pool.query(`
      SELECT COUNT(*) as total_shops,
             SUM(CASE WHEN is_active = TRUE THEN 1 ELSE 0 END) as active_shops
      FROM shops
    `);

    // Get product counts
    const [productCounts] = await pool.query(`
      SELECT COUNT(*) as total_products,
             SUM(stock) as total_stock
      FROM products
    `);

    // Get order counts by status
    const [orderCounts] = await pool.query(`
      SELECT status, COUNT(*) as count, SUM(total) as total_amount
      FROM orders
      GROUP BY status
    `);

    // Get ad counts by status (simplified - budget field may not exist)
    const [adCounts] = await pool.query(`
      SELECT status, COUNT(*) as count
      FROM ads
      GROUP BY status
    `);

    // Get recent users
    const [recentUsers] = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.phone_number, r.name as role, u.created_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ORDER BY u.created_at DESC
      LIMIT 5
    `);

    // Get recent shops
    const [recentShops] = await pool.query(`
      SELECT s.id, s.name, u.full_name as seller_name, s.created_at
      FROM shops s
      JOIN users u ON s.seller_id = u.id
      ORDER BY s.created_at DESC
      LIMIT 5
    `);

    // Get recent orders
    const [recentOrders] = await pool.query(`
      SELECT o.id, o.total, o.status, o.created_at, u.full_name as buyer_name, s.name as shop_name
      FROM orders o
      JOIN users u ON o.buyer_id = u.id
      JOIN shops s ON o.shop_id = s.id
      ORDER BY o.created_at DESC
      LIMIT 5
    `);

    // Get pending campaigns (skip if table doesn't exist)
    let pendingCampaigns = [];
    try {
      const [campaignsResult] = await pool.query(`
        SELECT ac.id, ac.title, ac.description, ac.total_budget, ac.created_at, s.name as shop_name, u.full_name as seller_name, u.email as seller_email
        FROM ad_campaigns ac
        JOIN shops s ON ac.shop_id = s.id
        JOIN users u ON s.seller_id = u.id
        WHERE ac.status = 'pending'
        ORDER BY ac.created_at DESC
        LIMIT 5
      `);
      pendingCampaigns = campaignsResult;
    } catch (error) {
      console.warn('Pending campaigns table not available:', error.message);
      // Continue without pending campaigns
    }

    // Get monthly sales for the current year
    const [monthlySales] = await pool.query(`
      SELECT MONTH(created_at) as month, SUM(total) as sales, COUNT(*) as orders
      FROM orders
      WHERE YEAR(created_at) = YEAR(CURDATE())
      GROUP BY MONTH(created_at)
      ORDER BY month ASC
    `);

    

      // Get platform stats (optional - won't crash if table doesn't exist)
      let platformStats =[];
      try {
        const [statsResult] = await pool.query(`
        SELECT date, total_users, total_orders, total_sales, total_ads
        FROM platform_stats
        ORDER BY date DESC
        LIMIT 30
      `);
        platformStats = statsResult;
      } catch(error) {
        console.warn('Platform stats table not available:', error.message);
        // Continue without platform stats
      }

    res.status(200).json({
        stats: {
          users: userCounts,
          shops: shopCounts[0],
          products: productCounts[0],
          orders: orderCounts,
          ads: adCounts,
          recent_users: recentUsers,
          recent_shops: recentShops,
          recent_orders: recentOrders,
          pending_campaigns: pendingCampaigns,
          monthly_sales: monthlySales,
          platform_stats: platformStats
        }
      });
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get all users
  const getUsers = async (req, res) => {
    try {
      const { role, isVerified, page = 1, limit = 10, search } = req.query;
      const offset = (page - 1) * limit;

      let query = `
      SELECT u.id, u.full_name, u.email, u.phone_number, u.is_verified, r.name as role, u.created_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
    `;
      const params = [];

      if (role) {
        query += ' WHERE r.name = ?';
        params.push(role);
      }

      if (isVerified !== undefined) {
        if (params.length > 0) {
          query += ' AND u.is_verified = ?';
        } else {
          query += ' WHERE u.is_verified = ?';
        }
        params.push(isVerified === 'true');
      }

      if (search) {
        if (params.length > 0) {
          query += ' AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ?)';
        } else {
          query += ' WHERE (u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ?)';
        }
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      query += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), offset);

      const [users] = await pool.query(query, params);

      // Get total count for pagination
      let countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      JOIN roles r ON u.role_id = r.id
    `;
      const countParams = [];

      if (role) {
        countQuery += ' WHERE r.name = ?';
        countParams.push(role);
      }

      if (isVerified !== undefined) {
        if (countParams.length > 0) {
          countQuery += ' AND u.is_verified = ?';
        } else {
          countQuery += ' WHERE u.is_verified = ?';
        }
        countParams.push(isVerified === 'true');
      }

      if (search) {
        if (countParams.length > 0) {
          countQuery += ' AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ?)';
        } else {
          countQuery += ' WHERE (u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ?)';
        }
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm, searchTerm);
      }

      const [countResult] = await pool.query(countQuery, countParams);
      const total = countResult[0].total;

      res.status(200).json({
        users,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get user details
  const getUserById = async (req, res) => {
    try {
      const { id } = req.params;

      const [users] = await pool.query(`
      SELECT u.id, u.full_name, u.email, u.phone_number, u.is_verified, r.name as role, u.created_at
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ?
    `, [id]);

      if (users.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      const user = users[0];

      // Get user's shops if seller
      if (user.role === 'seller') {
        const [shops] = await pool.query(
          'SELECT * FROM shops WHERE seller_id = ?',
          [id]
        );
        user.shops = shops;
      }

      res.status(200).json({ user });
    } catch (error) {
      console.error('Get user by ID error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Update user
  const updateUser = async (req, res) => {
    try {
      const { id } = req.params;
      const { full_name, email, phone_number, is_verified } = req.body;

      // Check if user exists
      const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);

      if (users.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Check if email or phone number is already used by another user
      if (email) {
        const [existingUsers] = await pool.query(
          'SELECT * FROM users WHERE email = ? AND id != ?',
          [email, id]
        );

        if (existingUsers.length > 0) {
          return res.status(409).json({ message: 'Email already in use' });
        }
      }

      if (phone_number) {
        const [existingUsers] = await pool.query(
          'SELECT * FROM users WHERE phone_number = ? AND id != ?',
          [phone_number, id]
        );

        if (existingUsers.length > 0) {
          return res.status(409).json({ message: 'Phone number already in use' });
        }
      }

      // Update user
      await pool.query(
        'UPDATE users SET full_name = ?, email = ?, phone_number = ?, is_verified = ? WHERE id = ?',
        [full_name, email, phone_number, is_verified, id]
      );

      res.status(200).json({ message: 'User updated successfully' });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Delete user
  const deleteUser = async (req, res) => {
    try {
      const { id } = req.params;

      // Check if user exists
      const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);

      if (users.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Delete user (cascade will handle related records)
      await pool.query('DELETE FROM users WHERE id = ?', [id]);

      res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Activate user
  const activateUser = async (req, res) => {
    try {
      const { id } = req.params;

      // Check if user exists
      const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);

      if (users.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Update only is_verified field
      await pool.query(
        'UPDATE users SET is_verified = ? WHERE id = ?',
        [true, id]
      );

      res.status(200).json({ message: 'Utilisateur activé avec succès' });
    } catch (error) {
      console.error('Activate user error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Deactivate user
  const deactivateUser = async (req, res) => {
    try {
      const { id } = req.params;

      // Check if user exists
      const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [id]);

      if (users.length === 0) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Update only is_verified field
      await pool.query(
        'UPDATE users SET is_verified = ? WHERE id = ?',
        [false, id]
      );

      res.status(200).json({ message: 'Utilisateur désactivé avec succès' });
    } catch (error) {
      console.error('Deactivate user error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get all shops
  const getShops = async (req, res) => {
    try {
      const { isActive, sellerId, page = 1, limit = 10, search } = req.query;
      const offset = (page - 1) * limit;

      let query = `
      SELECT s.*, u.full_name as seller_name, u.email as seller_email
      FROM shops s
      JOIN users u ON s.seller_id = u.id
    `;
      const params = [];

      if (isActive !== undefined) {
        query += ' WHERE s.is_active = ?';
        params.push(isActive === 'true');
      }

      if (sellerId) {
        if (params.length > 0) {
          query += ' AND s.seller_id = ?';
        } else {
          query += ' WHERE s.seller_id = ?';
        }
        params.push(sellerId);
      }

      if (search) {
        if (params.length > 0) {
          query += ' AND (s.name LIKE ? OR s.description LIKE ?)';
        } else {
          query += ' WHERE (s.name LIKE ? OR s.description LIKE ?)';
        }
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm);
      }

      query += ' ORDER BY s.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), offset);

      const [shops] = await pool.query(query, params);

      // Get product and order counts for each shop
      for (const shop of shops) {
        const [productCount] = await pool.query(
          'SELECT COUNT(*) as count FROM products WHERE shop_id = ?',
          [shop.id]
        );
        shop.product_count = productCount[0].count;

        const [orderCount] = await pool.query(
          'SELECT COUNT(*) as count FROM orders WHERE shop_id = ?',
          [shop.id]
        );
        shop.order_count = orderCount[0].count;
      }

      // Get total count for pagination
      let countQuery = `
      SELECT COUNT(*) as total
      FROM shops s
      JOIN users u ON s.seller_id = u.id
    `;
      const countParams = [];

      if (isActive !== undefined) {
        countQuery += ' WHERE s.is_active = ?';
        countParams.push(isActive === 'true');
      }

      if (sellerId) {
        if (countParams.length > 0) {
          countQuery += ' AND s.seller_id = ?';
        } else {
          countQuery += ' WHERE s.seller_id = ?';
        }
        countParams.push(sellerId);
      }

      if (search) {
        if (countParams.length > 0) {
          countQuery += ' AND (s.name LIKE ? OR s.description LIKE ?)';
        } else {
          countQuery += ' WHERE (s.name LIKE ? OR s.description LIKE ?)';
        }
        const searchTerm = `%${search}%`;
        countParams.push(searchTerm, searchTerm);
      }

      const [countResult] = await pool.query(countQuery, countParams);
      const total = countResult[0].total;

      res.status(200).json({
        shops,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get shops error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get shop details
  const getShopById = async (req, res) => {
    try {
      const { id } = req.params;

      const [shops] = await pool.query(`
      SELECT s.*, u.full_name as seller_name, u.email as seller_email, u.phone_number as seller_phone
      FROM shops s
      JOIN users u ON s.seller_id = u.id
      WHERE s.id = ?
    `, [id]);

      if (shops.length === 0) {
        return res.status(404).json({ message: 'Shop not found' });
      }

      const shop = shops[0];

      // Get shop stats
      const [productCount] = await pool.query(
        'SELECT COUNT(*) as count FROM products WHERE shop_id = ?',
        [id]
      );
      shop.product_count = productCount[0].count;

      const [orderCount] = await pool.query(
        'SELECT COUNT(*) as count FROM orders WHERE shop_id = ?',
        [id]
      );
      shop.order_count = orderCount[0].count;

      const [salesResult] = await pool.query(
        'SELECT SUM(total) as total_sales FROM orders WHERE shop_id = ? AND status IN ("paid", "shipped", "delivered")',
        [id]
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
      const { id } = req.params;
      const { name, description, logo, is_active, category } = req.body;

      // Check if shop exists
      const [shops] = await pool.query('SELECT * FROM shops WHERE id = ?', [id]);

      if (shops.length === 0) {
        return res.status(404).json({ message: 'Shop not found' });
      }

      // Build dynamic update query - only update fields that are provided
      const updates = [];
      const params = [];

      if (name !== undefined) {
        updates.push('name = ?');
        params.push(name);
      }

      if (description !== undefined) {
        updates.push('description = ?');
        params.push(description);
      }

      if (logo !== undefined) {
        updates.push('logo = ?');
        params.push(logo);
      }

      if (category !== undefined) {
        updates.push('category = ?');
        params.push(category);
      }

      // Only update is_active if it's explicitly provided (not undefined)
      if (is_active !== undefined && is_active !== null) {
        updates.push('is_active = ?');
        params.push(is_active);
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
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Activate shop
  const activateShop = async (req, res) => {
    try {
      const { id } = req.params;

      // Check if shop exists
      const [shops] = await pool.query('SELECT * FROM shops WHERE id = ?', [id]);

      if (shops.length === 0) {
        return res.status(404).json({ message: 'Shop not found' });
      }

      // Activate shop
      await pool.query('UPDATE shops SET is_active = ? WHERE id = ?', [true, id]);

      res.status(200).json({ message: 'Boutique activée avec succès' });
    } catch (error) {
      console.error('Activate shop error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Deactivate shop
  const deactivateShop = async (req, res) => {
    try {
      const { id } = req.params;

      // Check if shop exists
      const [shops] = await pool.query('SELECT * FROM shops WHERE id = ?', [id]);

      if (shops.length === 0) {
        return res.status(404).json({ message: 'Shop not found' });
      }

      // Deactivate shop
      await pool.query('UPDATE shops SET is_active = ? WHERE id = ?', [false, id]);

      res.status(200).json({ message: 'Boutique désactivée avec succès' });
    } catch (error) {
      console.error('Deactivate shop error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Delete shop
  const deleteShop = async (req, res) => {
    try {
      const { id } = req.params;

      // Check if shop exists
      const [shops] = await pool.query('SELECT * FROM shops WHERE id = ?', [id]);

      if (shops.length === 0) {
        return res.status(404).json({ message: 'Shop not found' });
      }

      // Delete shop (cascade will handle related records)
      await pool.query('DELETE FROM shops WHERE id = ?', [id]);

      res.status(200).json({ message: 'Shop deleted successfully' });
    } catch (error) {
      console.error('Delete shop error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Certify/verify shop
  const certifyShop = async (req, res) => {
    try {
      const { id } = req.params;
      const { certified } = req.body;

      // Check if shop exists
      const [shops] = await pool.query('SELECT * FROM shops WHERE id = ?', [id]);

      if (shops.length === 0) {
        return res.status(404).json({ message: 'Shop not found' });
      }

      // Update shop certification status
      // Try to update with both columns, fallback to just is_certified if certified_at doesn't exist
      try {
        await pool.query(
          'UPDATE shops SET is_certified = ?, certified_at = ? WHERE id = ?',
          [certified, certified ? new Date() : null, id]
        );
      } catch (error) {
        // If certified_at column doesn't exist, try with just is_certified
        if (error.code === 'ER_BAD_FIELD_ERROR' && error.message.includes('certified_at')) {
          await pool.query(
            'UPDATE shops SET is_certified = ? WHERE id = ?',
            [certified, id]
          );
        } else {
          throw error;
        }
      }

      res.status(200).json({
        message: certified ? 'Boutique certifiée avec succès' : 'Boutique décertifiée avec succès',
        certified
      });
    } catch (error) {
      console.error('Certify shop error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get all reports
  const getReports = async (req, res) => {
    try {
      const { status, targetType, page = 1, limit = 10 } = req.query;
      const offset = (page - 1) * limit;

      let query = `
      SELECT ar.*, u.full_name as reporter_name, r.name as reporter_role
      FROM admin_reports ar
      JOIN users u ON ar.reported_by = u.id
      JOIN roles r ON u.role_id = r.id
    `;
      const params = [];

      if (status) {
        query += ' WHERE ar.status = ?';
        params.push(status);
      }

      if (targetType) {
        if (params.length > 0) {
          query += ' AND ar.target_type = ?';
        } else {
          query += ' WHERE ar.target_type = ?';
        }
        params.push(targetType);
      }

      query += ' ORDER BY ar.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), offset);

      const [reports] = await pool.query(query, params);

      // Get target details for each report
      for (const report of reports) {
        if (report.target_type === 'user') {
          const [users] = await pool.query(
            'SELECT id, full_name, email, phone_number FROM users WHERE id = ?',
            [report.target_id]
          );
          report.target = users[0] || null;
        } else if (report.target_type === 'shop') {
          const [shops] = await pool.query(`
            SELECT s.*, u.full_name as seller_name
            FROM shops s
            JOIN users u ON s.seller_id = u.id
            WHERE s.id = ?
          `, [report.target_id]);
          report.target = shops[0] || null;
        } else if (report.target_type === 'product') {
          const [products] = await pool.query(`
            SELECT p.*, s.name as shop_name
            FROM products p
            JOIN shops s ON p.shop_id = s.id
            WHERE p.id = ?
          `, [report.target_id]);
          report.target = products[0] || null;
        }
      }

      // Get total count for pagination
      let countQuery = 'SELECT COUNT(*) as total FROM admin_reports ar';
      const countParams = [];

      if (status) {
        countQuery += ' WHERE ar.status = ?';
        countParams.push(status);
      }

      if (targetType) {
        if (countParams.length > 0) {
          countQuery += ' AND ar.target_type = ?';
        } else {
          countQuery += ' WHERE ar.target_type = ?';
        }
        countParams.push(targetType);
      }

      const [countResult] = await pool.query(countQuery, countParams);
      const total = countResult[0].total;

      res.status(200).json({
        reports,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get reports error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Create a new report
  const createReport = async (req, res) => {
    try {
      const { target_id, target_type, reporter_role, reason, description, order_id } = req.body;
      const reporter_id = req.user.id;

      // Validate required fields
      if (!target_id || !target_type || !reporter_role || !reason) {
        return res.status(400).json({ message: 'Missing required fields' });
      }

      // Validate and map target_type
      let mapped_target_type = target_type;
      if (target_type === 'buyer') {
        mapped_target_type = 'user';  // Map 'buyer' to 'user' for database storage
      }
      
      if (!['user', 'shop', 'product', 'order'].includes(mapped_target_type)) {
        return res.status(400).json({ message: 'Invalid target_type' });
      }

      // Validate reporter_role
      if (!['buyer', 'seller', 'superadmin'].includes(reporter_role)) {
        return res.status(400).json({ message: 'Invalid reporter_role' });
      }

      // Check if target exists
      let targetExists = false;
      if (mapped_target_type === 'user') {
        const [users] = await pool.query('SELECT id FROM users WHERE id = ?', [target_id]);
        targetExists = users.length > 0;
      } else if (mapped_target_type === 'shop') {
        const [shops] = await pool.query('SELECT id FROM shops WHERE id = ?', [target_id]);
        targetExists = shops.length > 0;
      } else if (mapped_target_type === 'product') {
        const [products] = await pool.query('SELECT id FROM products WHERE id = ?', [target_id]);
        targetExists = products.length > 0;
      } else if (mapped_target_type === 'order') {
        const [orders] = await pool.query('SELECT id FROM orders WHERE id = ?', [target_id]);
        targetExists = orders.length > 0;
      }

      if (!targetExists) {
        return res.status(400).json({ message: 'Target not found' });
      }

      // Combine reason and description for storage
      let full_reason = reason;
      if (description) {
        full_reason = `${reason}: ${description}`;
      }

      // Insert the report
      const [result] = await pool.query(
        'INSERT INTO admin_reports (reported_by, target_type, target_id, reason, status, order_id) VALUES (?, ?, ?, ?, ?, ?)',
        [reporter_id, mapped_target_type, target_id, full_reason, 'open', order_id || null]
      );

      const reportId = result.insertId;

      // Get the created report with details
      const [reports] = await pool.query(`
        SELECT ar.*, u.full_name as reporter_name, r.name as reporter_role
        FROM admin_reports ar
        JOIN users u ON ar.reported_by = u.id
        JOIN roles r ON u.role_id = r.id
        WHERE ar.id = ?
      `, [reportId]);

      const report = reports[0];

      res.status(201).json({
        message: 'Report created successfully',
        report
      });
    } catch (error) {
      console.error('Create report error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get report details
  const getReportById = async (req, res) => {
    try {
      const { id } = req.params;

      const [reports] = await pool.query(`
      SELECT ar.*, u.full_name as reporter_name, u.email as reporter_email
      FROM admin_reports ar
      JOIN users u ON ar.reported_by = u.id
      WHERE ar.id = ?
    `, [id]);

      if (reports.length === 0) {
        return res.status(404).json({ message: 'Report not found' });
      }

      const report = reports[0];

      // Get target details
      if (report.target_type === 'user') {
        const [users] = await pool.query(
          'SELECT id, full_name, email, phone_number FROM users WHERE id = ?',
          [report.target_id]
        );
        report.target = users[0] || null;
      } else if (report.target_type === 'shop') {
        const [shops] = await pool.query(`
        SELECT s.*, u.full_name as seller_name
        FROM shops s
        JOIN users u ON s.seller_id = u.id
        WHERE s.id = ?
      `, [report.target_id]);
        report.target = shops[0] || null;
      } else if (report.target_type === 'product') {
        const [products] = await pool.query(`
        SELECT p.*, s.name as shop_name
        FROM products p
        JOIN shops s ON p.shop_id = s.id
        WHERE p.id = ?
      `, [report.target_id]);
        report.target = products[0] || null;
      }

      res.status(200).json({ report });
    } catch (error) {
      console.error('Get report by ID error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Update report status
  const updateReportStatus = async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      // Check if report exists
      const [reports] = await pool.query('SELECT * FROM admin_reports WHERE id = ?', [id]);

      if (reports.length === 0) {
        return res.status(404).json({ message: 'Report not found' });
      }

      // Update report status
      await pool.query(
        'UPDATE admin_reports SET status = ? WHERE id = ?',
        [status, id]
      );

      res.status(200).json({ message: 'Report status updated successfully' });
    } catch (error) {
      console.error('Update report status error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get platform statistics
  const getPlatformStats = async (req, res) => {
    try {
      const { startDate, endDate } = req.query;

      let query = `
      SELECT date, total_users, total_orders, total_sales, total_ads
      FROM platform_stats
    `;
      const params = [];

      if (startDate) {
        query += ' WHERE date >= ?';
        params.push(startDate);
      }

      if (endDate) {
        if (params.length > 0) {
          query += ' AND date <= ?';
        } else {
          query += ' WHERE date <= ?';
        }
        params.push(endDate);
      }

      query += ' ORDER BY date DESC';

      const [stats] = await pool.query(query, params);

      res.status(200).json({ stats });
    } catch (error) {
      console.error('Get platform stats error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Update platform statistics
  const updatePlatformStats = async (req, res) => {
    try {
      const { date, total_users, total_orders, total_sales, total_ads } = req.body;

      // Check if stats for this date already exist
      const [existingStats] = await pool.query(
        'SELECT * FROM platform_stats WHERE date = ?',
        [date]
      );

      if (existingStats.length > 0) {
        // Update existing stats
        await pool.query(
          'UPDATE platform_stats SET total_users = ?, total_orders = ?, total_sales = ?, total_ads = ? WHERE date = ?',
          [total_users, total_orders, total_sales, total_ads, date]
        );
      } else {
        // Insert new stats
        await pool.query(
          'INSERT INTO platform_stats (date, total_users, total_orders, total_sales, total_ads) VALUES (?, ?, ?, ?, ?)',
          [date, total_users, total_orders, total_sales, total_ads]
        );
      }

      res.status(200).json({ message: 'Platform statistics updated successfully' });
    } catch (error) {
      console.error('Update platform stats error:', error);
      res.status(500).json({ message: 'Server error' });
    }
  };

  // Get all orders for admin dashboard
  const getAllOrders = async (req, res) => {
    try {
      const { status, page = 1, limit = 50, shop_id, buyer_id } = req.query;
      const offset = (page - 1) * limit;

      // ✅ NOUVEAU: Requête modifiée pour supporter shop_id NULL (commandes multi-boutiques)
      let query = `
        SELECT 
          o.*,
          u.full_name as buyer_name,
          u.email as buyer_email,
          u.phone_number as buyer_phone,
          s.name as shop_name,
          s.seller_id,
          seller.full_name as seller_name,
          seller.email as seller_email,
          d.id as delivery_id,
          d.status as delivery_status,
          d.assigned_at,
          d.validation_code,
          delivery_person.id as delivery_person_id,
          delivery_person.full_name as delivery_person_name,
          delivery_person.phone_number as delivery_person_phone,
          delivery_person.email as delivery_person_email
        FROM orders o
        JOIN users u ON o.buyer_id = u.id
        LEFT JOIN shops s ON o.shop_id = s.id
        LEFT JOIN users seller ON s.seller_id = seller.id
        LEFT JOIN deliveries d ON o.id = d.order_id
        LEFT JOIN users delivery_person ON d.delivery_person_id = delivery_person.id
      `;
      
      const params = [];
      const conditions = [];

      if (status) {
        conditions.push('o.status = ?');
        params.push(status);
      }

      if (shop_id) {
        conditions.push('o.shop_id = ?');
        params.push(shop_id);
      }

      if (buyer_id) {
        conditions.push('o.buyer_id = ?');
        params.push(buyer_id);
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), offset);

      const [orders] = await pool.query(query, params);

      // ✅ NOUVEAU: Get order items with shop information for each order
      for (const order of orders) {
        const [orderItems] = await pool.query(`
          SELECT 
            oi.*,
            p.name as product_name,
            p.image as product_image,
            p.price as product_price,
            p.shop_id,
            s.name as shop_name,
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
        
        // ✅ NOUVEAU: Créer la structure shops avec les produits regroupés par boutique
        const shopsMap = new Map();
        
        for (const item of orderItems) {
          if (!shopsMap.has(item.shop_id)) {
            shopsMap.set(item.shop_id, {
              id: item.shop_id,
              name: item.shop_name,
              address: item.shop_address || 'Adresse non renseignée',
              products: [],
              status: 'pending' // Par défaut
            });
          }
          
          shopsMap.get(item.shop_id).products.push(item.product_name);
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
        }
      }

      // ✅ NOUVEAU: Get total count for pagination - LEFT JOIN pour supporter shop_id NULL
      let countQuery = `
        SELECT COUNT(DISTINCT o.id) as total
        FROM orders o
        JOIN users u ON o.buyer_id = u.id
        LEFT JOIN shops s ON o.shop_id = s.id
        LEFT JOIN users seller ON s.seller_id = seller.id
        LEFT JOIN deliveries d ON o.id = d.order_id
        LEFT JOIN users delivery_person ON d.delivery_person_id = delivery_person.id
      `;
      
      const countParams = [];
      const countConditions = [];

      if (status) {
        countConditions.push('o.status = ?');
        countParams.push(status);
      }

      if (shop_id) {
        countConditions.push('o.shop_id = ?');
        countParams.push(shop_id);
      }

      if (buyer_id) {
        countConditions.push('o.buyer_id = ?');
        countParams.push(buyer_id);
      }

      if (countConditions.length > 0) {
        countQuery += ' WHERE ' + countConditions.join(' AND ');
      }

      const [countResult] = await pool.query(countQuery, countParams);
      const total = countResult[0].total;

      res.status(200).json({
        success: true,
        orders,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      console.error('Get all orders error:', error);
      res.status(500).json({ 
        success: false,
        message: 'Erreur lors de la récupération des commandes' 
      });
    }
  };

// Create delivery user
const createDeliveryUser = async (req, res) => {
  try {
    console.log('🚀 Création d\'un livreur par l\'admin:', req.body);

    const { 
      full_name, 
      email, 
      phone_number, 
      password, 
      delivery_index, 
      address, 
      vehicle_type, 
      notes 
    } = req.body;

    // Validation des champs requis
    if (!full_name || !email || !phone_number || !password || !delivery_index || !address || !vehicle_type) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs requis doivent être remplis'
      });
    }

    // Vérifier si l'email existe déjà
    const [existingUsers] = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [email.toLowerCase()]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Un utilisateur avec cet email existe déjà'
      });
    }

    // Vérifier si l'indice de livraison existe déjà
    const [existingDeliveryIndex] = await pool.query(
      'SELECT id FROM users WHERE phone_number LIKE ?',
      [`%${delivery_index}%`]
    );

    if (existingDeliveryIndex.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Un livreur avec cet indice existe déjà'
      });
    }

    // Hacher le mot de passe
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Obtenir l'ID du rôle delivery
    const [roles] = await pool.query('SELECT id FROM roles WHERE name = ?', ['delivery']);

    if (roles.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Rôle delivery non trouvé'
      });
    }

    const roleId = roles[0].id;

    // Créer l'utilisateur livreur
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, phone_number, password_hash, role_id, is_verified, wallet_balance) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [full_name, email.toLowerCase(), phone_number, passwordHash, roleId, true, 0]
    );

    const userId = result.insertId;

    console.log('✅ Livreur créé avec succès:', {
      id: userId,
      email: email,
      delivery_index: delivery_index
    });

    res.status(201).json({
      success: true,
      message: 'Livreur créé avec succès',
      user: {
        id: userId,
        email: email,
        full_name: full_name,
        delivery_index: delivery_index,
        vehicle_type: vehicle_type
      }
    });

  } catch (error) {
    console.error('❌ Erreur lors de la création du livreur:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur lors de la création du livreur'
    });
  }
};

// Delete order (SuperAdmin only)
const deleteOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user.id;

    // Vérifier que la commande existe
    const [orderRows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (orderRows.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Commande non trouvée' 
      });
    }

    const order = orderRows[0];

    // ✅ NOUVEAU: Restrictions de suppression pour la sécurité
    // Ne pas permettre la suppression de commandes livrées
    if (order.status === 'delivered') {
      return res.status(403).json({ 
        success: false,
        message: 'Impossible de supprimer une commande déjà livrée. Vous pouvez seulement l\'annuler.' 
      });
    }

    // Ne pas permettre la suppression de commandes en cours de livraison
    if (order.status === 'in_transit' || order.status === 'shipped') {
      return res.status(403).json({ 
        success: false,
        message: 'Impossible de supprimer une commande en cours de livraison. Veuillez d\'abord l\'annuler.' 
      });
    }

    // ✅ NOUVEAU: Récupérer les informations pour les notifications (multi-boutiques)
    const [orderItems] = await pool.query(`
      SELECT DISTINCT p.shop_id, s.name as shop_name, s.seller_id
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN shops s ON p.shop_id = s.id
      WHERE oi.order_id = ?
    `, [id]);

    // Vérifier s'il y a une livraison assignée
    const [deliveries] = await pool.query(
      'SELECT id, delivery_person_id FROM deliveries WHERE order_id = ?', 
      [id]
    );
    
    // Commencer une transaction
    await pool.query('START TRANSACTION');

    try {
      // Supprimer les éléments de commande associés
      await pool.query('DELETE FROM order_items WHERE order_id = ?', [id]);

      // Supprimer les livraisons associées
      if (deliveries.length > 0) {
        await pool.query('DELETE FROM deliveries WHERE order_id = ?', [id]);
      }

      // Supprimer la commande elle-même
      await pool.query('DELETE FROM orders WHERE id = ?', [id]);

      // Valider la transaction
      await pool.query('COMMIT');

      console.log(`✅ Commande ${id} supprimée par l'administrateur ${adminId}`);
      console.log(`   - Type: ${order.shop_id ? 'Mono-boutique' : 'Multi-boutiques'}`);
      console.log(`   - Boutiques impliquées: ${orderItems.length}`);
      console.log(`   - Statut: ${order.status}`);

      // ✅ NOUVEAU: Envoyer des notifications aux parties concernées
      try {
        const { createNotification } = require('../services/notificationService');

        // Notification à l'acheteur
        if (order.buyer_id) {
          await createNotification({
            user_id: order.buyer_id,
            type: 'order_deleted',
            title: 'Commande supprimée',
            message: `Votre commande #${id} a été supprimée par l'administrateur`,
            data: {
              order_id: id,
              deleted_at: new Date().toISOString(),
              deleted_by: 'admin'
            }
          });
        }

        // ✅ NOUVEAU: Notifications aux vendeurs (pour chaque boutique impliquée)
        for (const item of orderItems) {
          if (item.seller_id) {
            await createNotification({
              user_id: item.seller_id,
              type: 'order_deleted',
              title: 'Commande supprimée',
              message: `La commande #${id} contenant vos produits a été supprimée par l'administrateur`,
              data: {
                order_id: id,
                shop_id: item.shop_id,
                shop_name: item.shop_name,
                deleted_at: new Date().toISOString()
              }
            });
          }
        }

        // Notification au livreur si assigné
        if (deliveries.length > 0 && deliveries[0].delivery_person_id) {
          await createNotification({
            user_id: deliveries[0].delivery_person_id,
            type: 'delivery_cancelled',
            title: 'Livraison annulée',
            message: `La livraison de la commande #${id} a été annulée car la commande a été supprimée`,
            data: {
              order_id: id,
              delivery_id: deliveries[0].id,
              deleted_at: new Date().toISOString()
            }
          });
        }
      } catch (notificationError) {
        console.error('⚠️ Erreur lors de l\'envoi des notifications:', notificationError);
        // Ne pas faire échouer la suppression si les notifications échouent
      }
      
      res.json({
        success: true,
        message: 'Commande supprimée avec succès',
        deletedOrderId: parseInt(id),
        details: {
          shops_affected: orderItems.length,
          was_multi_shop: order.shop_id === null,
          had_delivery: deliveries.length > 0
        }
      });

    } catch (error) {
      // Annuler la transaction en cas d'erreur
      await pool.query('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('❌ Erreur lors de la suppression de la commande:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la suppression de la commande',
      error: error.message
    });
  }
};


// Recharge seller wallet by admin
const rechargeSellerWallet = async (req, res) => {
  try {
    const adminId = req.user.id;
    const { seller_id, amount, reason } = req.body;

    // Validation
    if (!seller_id || !amount || amount <= 0) {
      return res.status(400).json({ 
        success: false,
        message: 'ID vendeur et montant valide requis' 
      });
    }

    // Minimum recharge: 100 FCFA
    if (amount < 100) {
      return res.status(400).json({ 
        success: false,
        message: 'Le montant minimum de rechargement est de 100 FCFA' 
      });
    }

    // Verify seller exists and is a seller
    const [sellers] = await pool.query(
      `SELECT u.id, u.full_name, u.email, r.name as role 
       FROM users u 
       JOIN roles r ON u.role_id = r.id 
       WHERE u.id = ? AND r.name = 'seller'`,
      [seller_id]
    );

    if (sellers.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Vendeur non trouvé'
      });
    }

    const seller = sellers[0];

    // Start database transaction
    await pool.query('START TRANSACTION');

    try {
      // Get or create wallet_balances record
      const [walletBalances] = await pool.query(
        'SELECT * FROM wallet_balances WHERE user_id = ?',
        [seller_id]
      );

      let currentBalance = 0;
      let currentAvailableBalance = 0;
      let newBalance = amount;
      let newAvailableBalance = amount;

      if (walletBalances.length === 0) {
        // Create wallet_balances record
        await pool.query(
          `INSERT INTO wallet_balances (user_id, balance, available_balance, pending_balance, currency) 
           VALUES (?, ?, ?, 0, 'XAF')`,
          [seller_id, amount, amount]
        );
        console.log(`Wallet created for seller ${seller_id} with ${amount} FCFA`);
      } else {
        // Update existing wallet_balances
        currentBalance = parseFloat(walletBalances[0].balance || 0);
        currentAvailableBalance = parseFloat(walletBalances[0].available_balance || 0);
        newBalance = currentBalance + amount;
        newAvailableBalance = currentAvailableBalance + amount;

        await pool.query(
          `UPDATE wallet_balances 
           SET balance = ?, 
               available_balance = ?,
               updated_at = CURRENT_TIMESTAMP 
           WHERE user_id = ?`,
          [newBalance, newAvailableBalance, seller_id]
        );
        console.log(`Wallet updated for seller ${seller_id}: ${currentBalance} -> ${newBalance} FCFA`);
      }

      // Also update users.wallet_balance for backwards compatibility
      await pool.query(
        'UPDATE users SET wallet_balance = ? WHERE id = ?',
        [newBalance, seller_id]
      );

      // Record transaction in wallet_transactions
      const referenceId = `ADM_RECH_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await pool.query(
        `INSERT INTO wallet_transactions 
         (user_id, transaction_type, amount, balance_after, description, reference_id, status, payment_method, metadata) 
         VALUES (?, 'credit', ?, ?, ?, ?, 'completed', 'admin_recharge', ?)`,
        [
          seller_id,
          amount,
          newBalance,
          reason || `Rechargement par administrateur`,
          referenceId,
          JSON.stringify({
            admin_id: adminId,
            reason: reason || 'Rechargement manuel',
            previous_balance: currentBalance,
            new_balance: newBalance,
            previous_available_balance: currentAvailableBalance,
            new_available_balance: newAvailableBalance
          })
        ]
      );

      // Get admin info for notification
      const [admins] = await pool.query(
        'SELECT full_name, email FROM users WHERE id = ?',
        [adminId]
      );
      const adminName = admins[0]?.full_name || 'Administrateur';

      // Send notification to seller (optional - if notification system exists)
      try {
        const notificationService = require('../services/notificationService');
        await notificationService.sendNotification({
          userId: seller_id,
          type: 'wallet_recharge',
          title: 'Rechargement de portefeuille',
          message: `Votre portefeuille a été rechargé de ${amount.toLocaleString()} FCFA par ${adminName}`,
          data: {
            amount,
            new_balance: newBalance,
            new_available_balance: newAvailableBalance,
            reference_id: referenceId
          }
        });
      } catch (notifError) {
        console.log('Notification non envoyée:', notifError.message);
        // Continue even if notification fails
      }

      await pool.query('COMMIT');

      res.status(200).json({
        success: true,
        message: `Portefeuille rechargé avec succès`,
        data: {
          seller: {
            id: seller.id,
            name: seller.full_name,
            email: seller.email
          },
          transaction: {
            amount,
            previous_balance: currentBalance,
            new_balance: newBalance,
            previous_available_balance: currentAvailableBalance,
            new_available_balance: newAvailableBalance,
            reference_id: referenceId,
            reason: reason || 'Rechargement manuel'
          }
        }
      });
    } catch (error) {
      await pool.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Recharge seller wallet error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors du rechargement du portefeuille' 
    });
  }
};

// Get all sellers with wallet info for admin
const getSellersForRecharge = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        u.id, 
        u.full_name, 
        u.email, 
        u.phone_number, 
        COALESCE(wb.balance, 0) as wallet_balance,
        COALESCE(wb.available_balance, 0) as available_balance,
        COALESCE(wb.pending_balance, 0) as pending_balance,
        wb.currency,
        u.created_at,
        COUNT(DISTINCT s.id) as shop_count,
        COUNT(DISTINCT o.id) as order_count,
        COALESCE(SUM(CASE WHEN o.status IN ('paid', 'delivered', 'shipped') THEN o.total ELSE 0 END), 0) as total_sales
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN wallet_balances wb ON u.id = wb.user_id
      LEFT JOIN shops s ON u.id = s.seller_id AND s.is_active = 1
      LEFT JOIN orders o ON s.id = o.shop_id
      WHERE r.name = 'seller'
    `;
    
    const params = [];

    if (search) {
      query += ' AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }

    query += `
      GROUP BY u.id, u.full_name, u.email, u.phone_number, wb.balance, wb.available_balance, wb.pending_balance, wb.currency, u.created_at
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?
    `;
    params.push(parseInt(limit), offset);

    const [sellers] = await pool.query(query, params);

    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT u.id) as total
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE r.name = 'seller'
    `;
    const countParams = [];

    if (search) {
      countQuery += ' AND (u.full_name LIKE ? OR u.email LIKE ? OR u.phone_number LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;

    res.status(200).json({
      success: true,
      sellers: sellers.map(s => ({
        id: s.id,
        name: s.full_name,
        email: s.email,
        phone: s.phone_number,
        wallet_balance: parseFloat(s.wallet_balance || 0),
        available_balance: parseFloat(s.available_balance || 0),
        pending_balance: parseFloat(s.pending_balance || 0),
        currency: s.currency || 'XAF',
        shop_count: s.shop_count,
        order_count: s.order_count,
        total_sales: parseFloat(s.total_sales || 0),
        created_at: s.created_at
      })),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        total_pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get sellers for recharge error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de la récupération des vendeurs' 
    });
  }
};

// Get admin wallet statistics
const getAdminWalletStats = async (req, res) => {
  try {
    // Get admin wallet balance (assuming it exists in a table or calculated)
    // For now, we'll simulate with default values based on your algorithm
    let adminWalletBalance = 0;
    try {
      const [walletResult] = await pool.query(`
        SELECT balance FROM admin_wallet LIMIT 1
      `);
      adminWalletBalance = walletResult[0]?.balance || 0;
    } catch (error) {
      console.warn('Admin wallet table not available, using default balance:', error.message);
      adminWalletBalance = 0;
    }

    // Get transaction statistics
    const [commissionLivraison] = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total FROM admin_wallet_transactions
      WHERE type = 'commission_livraison' AND status = 'success'
    `);

    const [revenuPub] = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total FROM admin_wallet_transactions
      WHERE type = 'revenu_pub' AND status = 'success'
    `);

    const [retraitsVendeurs] = await pool.query(`
      SELECT COALESCE(SUM(amount), 0) as total FROM admin_wallet_transactions
      WHERE type = 'paiement_vendeur' AND status = 'success'
    `);

    const [totalTransactions] = await pool.query(`
      SELECT COUNT(*) as total FROM admin_wallet_transactions
    `);

    // Get recent transactions
    const [recentTransactions] = await pool.query(`
      SELECT
        awt.*,
        u.full_name as seller_name,
        o.buyer_id,
        buyer.full_name as buyer_name
      FROM admin_wallet_transactions awt
      LEFT JOIN users u ON awt.seller_id = u.id
      LEFT JOIN orders o ON awt.order_id = o.id
      LEFT JOIN users buyer ON o.buyer_id = buyer.id
      ORDER BY awt.created_at DESC
      LIMIT 20
    `);

    // Map transactions to frontend format
    const transactions = recentTransactions.map(t => ({
      id: t.id.toString(),
      type: t.type,
      amount: parseFloat(t.amount || 0),
      date: t.created_at || new Date().toISOString(),
      seller_id: t.seller_id?.toString(),
      seller_name: t.seller_name,
      status: t.status,
      order_id: t.order_id?.toString(),
      buyer_name: t.buyer_name
    }));

    // Calculate seller wallet statistics for display logic
    const [sellerWalletStats] = await pool.query(`
      SELECT
        COALESCE(SUM(balance), 0) as total_balance,
        COALESCE(SUM(available_balance), 0) as total_available,
        COALESCE(SUM(pending_balance), 0) as total_pending
      FROM wallet_balances wb
      JOIN users u ON wb.user_id = u.id
      JOIN roles r ON u.role_id = r.id
      WHERE r.name = 'seller'
    `);

    const stats = {
      balance: parseFloat(adminWalletBalance),
      total_commission_livraison: parseFloat(commissionLivraison[0].total),
      total_revenu_pub: parseFloat(revenuPub[0].total),
      total_retraits_vendeurs: parseFloat(retraitsVendeurs[0].total),
      total_transactions: parseInt(totalTransactions[0].total),
      recent_transactions: transactions,
      // Add seller wallet summary for display logic
      seller_wallet_summary: {
        total_balance: parseFloat(sellerWalletStats[0].total_balance || 0),
        total_available: parseFloat(sellerWalletStats[0].total_available || 0),
        total_pending: parseFloat(sellerWalletStats[0].total_pending || 0)
      }
    };

    res.status(200).json({ stats });
  } catch (error) {
    console.error('Get admin wallet stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get sales by category data for charts (toutes les catégories réelles)
const getSalesByCategory = async (req, res) => {
  try {
    // Regrouper par la colonne réelle `products.category` (pas de CASE fallback "Autres")
    // On normalise la valeur à 'Non catégorisée' si NULL/vides
    const [categorySales] = await pool.query(`
      SELECT
        CASE
          WHEN p.category IS NULL OR TRIM(p.category) = '' THEN 'Non catégorisée'
          ELSE p.category
        END AS category,
        SUM(oi.price * oi.quantity) AS sales,
        COUNT(DISTINCT oi.order_id) AS orders,
        SUM(oi.quantity) AS items_sold
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status IN ('paid', 'delivered', 'shipped')
      GROUP BY
        CASE
          WHEN p.category IS NULL OR TRIM(p.category) = '' THEN 'Non catégorisée'
          ELSE p.category
        END
      ORDER BY sales DESC
    `);

    const formattedCategories = categorySales.map(item => ({
      name: String(item.category),
      value: Number(item.sales) || 0,
      count: Number(item.items_sold) || 0,
      orders: Number(item.orders) || 0
    }));

    res.status(200).json({
      success: true,
      categories: formattedCategories,
      total_categories: formattedCategories.length,
      total_sales: formattedCategories.reduce((sum, cat) => sum + cat.value, 0),
      total_orders: formattedCategories.reduce((sum, cat) => sum + cat.orders, 0)
    });
  } catch (error) {
    console.error('Get sales by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des ventes par catégorie'
    });
  }
};

// Get delivery commission history
const getDeliveryCommissionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 20, startDate, endDate, sellerId } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT
        awt.*,
        u.full_name as seller_name,
        u.email as seller_email,
        o.id as order_id,
        o.total as order_total,
        o.status as order_status,
        o.created_at as order_date,
        d.delivery_person_id,
        dp.full_name as delivery_person_name
      FROM admin_wallet_transactions awt
      LEFT JOIN users u ON awt.seller_id = u.id
      LEFT JOIN orders o ON awt.order_id = o.id
      LEFT JOIN deliveries d ON o.id = d.order_id
      LEFT JOIN users dp ON d.delivery_person_id = dp.id
      WHERE awt.type = 'commission_livraison'
    `;

    const params = [];
    const conditions = [];

    if (startDate) {
      conditions.push('awt.created_at >= ?');
      params.push(startDate);
    }

    if (endDate) {
      conditions.push('awt.created_at <= ?');
      params.push(endDate);
    }

    if (sellerId) {
      conditions.push('awt.seller_id = ?');
      params.push(sellerId);
    }

    if (conditions.length > 0) {
      query += ' AND ' + conditions.join(' AND ');
    }

    query += ' ORDER BY awt.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), offset);

    const [commissions] = await pool.query(query, params);

    // Get total count for pagination
    let countQuery = `
      SELECT COUNT(*) as total
      FROM admin_wallet_transactions awt
      WHERE awt.type = 'commission_livraison'
    `;

    const countParams = [];
    const countConditions = [];

    if (startDate) {
      countConditions.push('awt.created_at >= ?');
      countParams.push(startDate);
    }

    if (endDate) {
      countConditions.push('awt.created_at <= ?');
      countParams.push(endDate);
    }

    if (sellerId) {
      countConditions.push('awt.seller_id = ?');
      countParams.push(sellerId);
    }

    if (countConditions.length > 0) {
      countQuery += ' AND ' + countConditions.join(' AND ');
    }

    const [countResult] = await pool.query(countQuery, countParams);
    const total = countResult[0].total;

    // Get summary statistics
    const [summaryStats] = await pool.query(`
      SELECT
        COUNT(*) as total_commissions,
        COALESCE(SUM(amount), 0) as total_amount,
        AVG(amount) as average_commission,
        MIN(amount) as min_commission,
        MAX(amount) as max_commission
      FROM admin_wallet_transactions
      WHERE type = 'commission_livraison' AND status = 'success'
    `);

    const commissionHistory = commissions.map(c => ({
      id: c.id.toString(),
      amount: parseFloat(c.amount || 0),
      date: c.created_at || new Date().toISOString(),
      seller_id: c.seller_id?.toString(),
      seller_name: c.seller_name,
      seller_email: c.seller_email,
      order_id: c.order_id?.toString(),
      order_total: parseFloat(c.order_total || 0),
      order_status: c.order_status,
      order_date: c.order_date,
      delivery_person_id: c.delivery_person_id?.toString(),
      delivery_person_name: c.delivery_person_name,
      status: c.status,
      description: c.description
    }));

    res.status(200).json({
      success: true,
      commissions: commissionHistory,
      summary: {
        total_commissions: parseInt(summaryStats[0].total_commissions),
        total_amount: parseFloat(summaryStats[0].total_amount),
        average_commission: parseFloat(summaryStats[0].average_commission || 0),
        min_commission: parseFloat(summaryStats[0].min_commission || 0),
        max_commission: parseFloat(summaryStats[0].max_commission || 0)
      },
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        total_pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get delivery commission history error:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération de l\'historique des commissions de livraison' });
  }
};

// Warn a user
const warnUser = async (req, res) => {
  try {
    const { userId, reason, disputeId, disputeType, reportedBy } = req.body;
    const adminId = req.user.id;

    // Validation des champs requis
    if (!userId || !reason) {
      return res.status(400).json({ 
        success: false,
        message: 'User ID et raison sont requis' 
      });
    }

    // Vérifier que l'utilisateur existe
    const [users] = await pool.query('SELECT id, full_name, email FROM users WHERE id = ?', [userId]);
    if (users.length === 0) {
      return res.status(404).json({ 
        success: false,
        message: 'Utilisateur non trouvé' 
      });
    }

    const user = users[0];

    // Créer l'avertissement dans la base de données
    const [result] = await pool.query(
      'INSERT INTO warnings (user_id, admin_id, reason, dispute_id, dispute_type, reported_by, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
      [userId, adminId, reason, disputeId || null, disputeType || null, reportedBy || null]
    );

    const warningId = result.insertId;

    // Créer une notification pour l'utilisateur averti
    const warningMessage = `⚠️ Avertissement: ${reason}${disputeId ? ` (Signalement #${disputeId})` : ''}`;
    
    await pool.query(
      'INSERT INTO notifications (user_id, message, is_read, created_at) VALUES (?, ?, ?, NOW())',
      [userId, warningMessage, false]
    );

    console.log('✅ Avertissement envoyé:', {
      id: warningId,
      userId: userId,
      userName: user.full_name,
      adminId: adminId,
      reason: reason.substring(0, 50) + '...'
    });

    // Émettre une notification WebSocket si disponible
    try {
      const { notifyUser } = require('../services/websocketService');
      if (notifyUser) {
        notifyUser(userId, {
          type: 'warning',
          title: 'Avertissement de l\'administration',
          message: reason,
          disputeId: disputeId,
          timestamp: new Date().toISOString()
        });
      }
    } catch (wsError) {
      console.warn('⚠️ WebSocket notification non disponible:', wsError.message);
    }

    res.status(201).json({ 
      success: true,
      message: 'Avertissement envoyé avec succès',
      warning: {
        id: warningId,
        userId: userId,
        userName: user.full_name,
        reason: reason.substring(0, 50),
        createdAt: new Date()
      }
    });

  } catch (error) {
    console.error('❌ Erreur lors de l\'envoi de l\'avertissement:', error);
    res.status(500).json({ 
      success: false,
      message: 'Erreur lors de l\'envoi de l\'avertissement' 
    });
  }
};

module.exports = {
  getDashboardStats,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  activateUser,
  deactivateUser,
  getShops,
  getShopById,
  updateShop,
  activateShop,
  deactivateShop,
  deleteShop,
  certifyShop,
  getReports,
  getReportById,
  updateReportStatus,
  getPlatformStats,
  updatePlatformStats,
  getAllOrders,
  createDeliveryUser,
  deleteOrder,
  rechargeSellerWallet,
  getSellersForRecharge,
  getAdminWalletStats,
  getDeliveryCommissionHistory,
  getSalesByCategory,
  createReport,
  warnUser
};