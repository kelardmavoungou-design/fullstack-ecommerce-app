const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/adminController');

// Import campaign management functions from adCampaignController
const {
  approveCampaign,
  rejectCampaign,
  getPendingCampaigns
} = require('../controllers/adCampaignController');

// Import delivery management functions
const {
  assignDeliveryToPerson,
  getAllDeliveries,
  getAvailableDeliveryPersonnel,
  createManualDelivery,
  createCompleteDelivery,
  getDeliveryStats,
  getDeliveryPersonnelWithWorkload,
  getOrdersPendingDelivery,
  assignDeliveryToOrder,
  unassignDeliveryFromOrder
} = require('../services/deliveryManagementService');

// Import notification management functions
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount
} = require('../controllers/adminNotificationController');

const { authenticateToken, isSuperAdmin } = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * @swagger
 * components:
 *   schemas:
 *     DashboardStats:
 *       type: object
 *       properties:
 *         users:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               role:
 *                 type: string
 *                 description: User role
 *               count:
 *                 type: integer
 *                 description: Number of users with this role
 *         shops:
 *           type: object
 *           properties:
 *             total_shops:
 *               type: integer
 *               description: Total number of shops
 *             active_shops:
 *               type: integer
 *               description: Number of active shops
 *         products:
 *           type: object
 *           properties:
 *             total_products:
 *               type: integer
 *               description: Total number of products
 *             total_stock:
 *               type: integer
 *               description: Total stock across all products
 *         orders:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 description: Order status
 *               count:
 *                 type: integer
 *                 description: Number of orders with this status
 *               total_amount:
 *                 type: number
 *                 format: decimal
 *                 description: Total amount of orders with this status
 *         ads:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               status:
 *                 type: string
 *                 description: Ad status
 *               count:
 *                 type: integer
 *                 description: Number of ads with this status
 *               total_budget:
 *                 type: number
 *                 format: decimal
 *                 description: Total budget of ads with this status
 *         recent_users:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/User'
 *         recent_shops:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Shop'
 *         recent_orders:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/SellerOrder'
 *         pending_ads:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Ad'
 *         monthly_sales:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               month:
 *                 type: integer
 *                 description: Month number (1-12)
 *               sales:
 *                 type: number
 *                 format: decimal
 *                 description: Sales amount for the month
 *               orders:
 *                 type: integer
 *                 description: Number of orders for the month
 *         platform_stats:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 description: Date
 *               total_users:
 *                 type: integer
 *                 description: Total users on this date
 *               total_orders:
 *                 type: integer
 *                 description: Total orders on this date
 *               total_sales:
 *                 type: number
 *                 format: decimal
 *                 description: Total sales on this date
 *               total_ads:
 *                 type: integer
 *                 description: Total ads on this date
 *     AdminUser:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: User ID
 *         full_name:
 *           type: string
 *           description: User's full name
 *         email:
 *           type: string
 *           description: User's email
 *         phone_number:
 *           type: string
 *           description: User's phone number
 *         is_verified:
 *           type: boolean
 *           description: User verification status
 *         role:
 *           type: string
 *           description: User role
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: User creation date
 *         shops:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Shop'
 *     AdminShop:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: Shop ID
 *         seller_id:
 *           type: integer
 *           description: Seller ID
 *         name:
 *           type: string
 *           description: Shop name
 *         description:
 *           type: string
 *           description: Shop description
 *         logo:
 *           type: string
 *           description: Shop logo URL
 *         is_active:
 *           type: boolean
 *           description: Shop active status
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Shop creation date
 *         seller_name:
 *           type: string
 *           description: Seller name
 *         seller_email:
 *           type: string
 *           description: Seller email
 *         product_count:
 *           type: integer
 *           description: Number of products in shop
 *         order_count:
 *           type: integer
 *           description: Number of orders for shop
 *         total_sales:
 *           type: number
 *           format: decimal
 *           description: Total sales amount
 *     Report:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           description: Report ID
 *         reported_by:
 *           type: integer
 *           description: User ID who reported
 *         target_type:
 *           type: string
 *           enum: [user, shop, product]
 *           description: Type of target being reported
 *         target_id:
 *           type: integer
 *           description: ID of target being reported
 *         reason:
 *           type: string
 *           description: Reason for report
 *         status:
 *           type: string
 *           enum: [open, closed]
 *           description: Report status
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Report creation date
 *         reporter_name:
 *           type: string
 *           description: Name of user who reported
 *         reporter_email:
 *           type: string
 *           description: Email of user who reported
 *         target:
 *           type: object
 *           description: Target details (varies by target_type)
 *     PlatformStats:
 *       type: object
 *       properties:
 *         date:
 *           type: string
 *           format: date
 *           description: Date
 *         total_users:
 *           type: integer
 *           description: Total users on this date
 *         total_orders:
 *           type: integer
 *           description: Total orders on this date
 *         total_sales:
 *           type: number
 *           format: decimal
 *           description: Total sales on this date
 *         total_ads:
 *           type: integer
 *           description: Total ads on this date
 */

/**
 * @swagger
 * /api/admin/dashboard:
 *   get:
 *     summary: Get dashboard statistics (SuperAdmin only)
 *     tags: [Admin Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/dashboard', authenticateToken, isSuperAdmin, getDashboardStats);

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all users (SuperAdmin only)
 *     tags: [Admin Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [buyer, seller, superadmin]
 *         description: User role filter
 *       - in: query
 *         name: isVerified
 *         schema:
 *           type: string
 *           enum: [true, false]
 *         description: User verification status filter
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
 *         description: Search term
 *     responses:
 *       200:
 *         description: Users retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/users', authenticateToken, isSuperAdmin, getUsers);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   get:
 *     summary: Get user details by ID (SuperAdmin only)
 *     tags: [Admin Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User details retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.get('/admin/users/:id', authenticateToken, isSuperAdmin, getUserById);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   put:
 *     summary: Update user (SuperAdmin only)
 *     tags: [Admin Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               full_name:
 *                 type: string
 *                 description: User's full name
 *               email:
 *                 type: string
 *                 format: email
 *                 description: User's email
 *               phone_number:
 *                 type: string
 *                 description: User's phone number
 *               is_verified:
 *                 type: boolean
 *                 description: User verification status
 *     responses:
 *       200:
 *         description: User updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *       409:
 *         description: Email or phone number already in use
 *       500:
 *         description: Server error
 */
router.put('/admin/users/:id', authenticateToken, isSuperAdmin, updateUser);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   delete:
 *     summary: Delete user (SuperAdmin only)
 *     tags: [Admin Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.delete('/admin/users/:id', authenticateToken, isSuperAdmin, deleteUser);

/**
 * @swagger
 * /api/admin/users/{id}/activate:
 *   patch:
 *     summary: Activate user (SuperAdmin only)
 *     tags: [Admin Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User activated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.patch('/admin/users/:id/activate', authenticateToken, isSuperAdmin, activateUser);

/**
 * @swagger
 * /api/admin/users/{id}/deactivate:
 *   patch:
 *     summary: Deactivate user (SuperAdmin only)
 *     tags: [Admin Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     responses:
 *       200:
 *         description: User deactivated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.patch('/admin/users/:id/deactivate', authenticateToken, isSuperAdmin, deactivateUser);

/**
 * @swagger
 * /api/admin/users/warning:
 *   post:
 *     summary: Send a warning to a user (SuperAdmin only)
 *     tags: [Admin Users]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - reason
 *             properties:
 *               userId:
 *                 type: integer
 *                 description: ID of the user to warn
 *               reason:
 *                 type: string
 *                 description: Reason for the warning
 *               disputeId:
 *                 type: string
 *                 description: Optional dispute ID
 *               disputeType:
 *                 type: string
 *                 description: Type of dispute
 *               reportedBy:
 *                 type: string
 *                 description: Name of the person who reported
 *     responses:
 *       201:
 *         description: Warning sent successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.post('/admin/users/warning', authenticateToken, isSuperAdmin, warnUser);

/**
 * @swagger
 * /api/admin/shops:
 *   get:
 *     summary: Get all shops (SuperAdmin only)
 *     tags: [Admin Shops]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: isActive
 *         schema:
 *           type: string
 *           enum: [true, false]
 *         description: Shop active status filter
 *       - in: query
 *         name: sellerId
 *         schema:
 *           type: integer
 *         description: Seller ID filter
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
 *         description: Search term
 *     responses:
 *       200:
 *         description: Shops retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/shops', authenticateToken, isSuperAdmin, getShops);

/**
 * @swagger
 * /api/admin/shops/{id}:
 *   get:
 *     summary: Get shop details by ID (SuperAdmin only)
 *     tags: [Admin Shops]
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
 *         description: Shop details retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Shop not found
 *       500:
 *         description: Server error
 */
router.get('/admin/shops/:id', authenticateToken, isSuperAdmin, getShopById);

/**
 * @swagger
 * /api/admin/shops/{id}:
 *   put:
 *     summary: Update shop (SuperAdmin only)
 *     tags: [Admin Shops]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Shop ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Shop name
 *               description:
 *                 type: string
 *                 description: Shop description
 *               logo:
 *                 type: string
 *                 description: Shop logo URL
 *               is_active:
 *                 type: boolean
 *                 description: Shop active status
 *     responses:
 *       200:
 *         description: Shop updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Shop not found
 *       500:
 *         description: Server error
 */
router.put('/admin/shops/:id', authenticateToken, isSuperAdmin, updateShop);

/**
 * @swagger
 * /api/admin/shops/{id}:
 *   delete:
 *     summary: Delete shop (SuperAdmin only)
 *     tags: [Admin Shops]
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
 *         description: Shop deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Shop not found
 *       500:
 *         description: Server error
 */
router.delete('/admin/shops/:id', authenticateToken, isSuperAdmin, deleteShop);

/**
 * @swagger
 * /api/admin/shops/{id}/certify:
 *   put:
 *     summary: Certify or uncertify a shop
 *     tags: [Admin Shops]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Shop ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - certified
 *             properties:
 *               certified:
 *                 type: boolean
 *                 description: Whether to certify (true) or uncertify (false) the shop
 *     responses:
 *       200:
 *         description: Shop certification status updated successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Shop not found
 *       500:
 *         description: Server error
 */
router.put('/admin/shops/:id/certify', authenticateToken, isSuperAdmin, certifyShop);

/**
 * @swagger
 * /api/admin/shops/{id}/activate:
 *   patch:
 *     summary: Activate shop (SuperAdmin only)
 *     tags: [Admin Shops]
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
 *         description: Shop activated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Shop not found
 *       500:
 *         description: Server error
 */
router.patch('/admin/shops/:id/activate', authenticateToken, isSuperAdmin, activateShop);

/**
 * @swagger
 * /api/admin/shops/{id}/deactivate:
 *   patch:
 *     summary: Deactivate shop (SuperAdmin only)
 *     tags: [Admin Shops]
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
 *         description: Shop deactivated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Shop not found
 *       500:
 *         description: Server error
 */
router.patch('/admin/shops/:id/deactivate', authenticateToken, isSuperAdmin, deactivateShop);

/**
 * @swagger
 * /api/admin/orders:
 *   get:
 *     summary: Get all orders (SuperAdmin only)
 *     tags: [Admin Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, confirmed, processing, shipped, delivered, cancelled]
 *         description: Order status filter
 *       - in: query
 *         name: shop_id
 *         schema:
 *           type: integer
 *         description: Shop ID filter
 *       - in: query
 *         name: buyer_id
 *         schema:
 *           type: integer
 *         description: Buyer ID filter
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
 *         description: Number of items per page
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 orders:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       buyer_name:
 *                         type: string
 *                       buyer_email:
 *                         type: string
 *                       shop_name:
 *                         type: string
 *                       seller_name:
 *                         type: string
 *                       total:
 *                         type: number
 *                       status:
 *                         type: string
 *                       created_at:
 *                         type: string
 *                       items:
 *                         type: array
 *                         items:
 *                           type: object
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
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/orders', authenticateToken, isSuperAdmin, getAllOrders);

/**
 * @swagger
 * /api/admin/orders/{id}:
 *   delete:
 *     summary: Delete an order (SuperAdmin only)
 *     tags: [Admin Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID
 *     responses:
 *       200:
 *         description: Order deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 deletedOrderId:
 *                   type: integer
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Order not found
 *       500:
 *         description: Server error
 */
router.delete('/admin/orders/:id', authenticateToken, isSuperAdmin, deleteOrder);

/**
 * @swagger
 * /api/admin/orders/{id}/cancel:
 *   put:
 *     summary: Cancel an order (SuperAdmin only)
 *     tags: [Admin Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Order ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *                 description: Reason for cancellation
 *               cancelled_by:
 *                 type: string
 *                 description: Who cancelled the order
 *     responses:
 *       200:
 *         description: Order cancelled successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Order not found
 *       500:
 *         description: Server error
 */
router.put('/admin/orders/:id/cancel', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, cancelled_by } = req.body;
    const adminId = req.user.id;

    const pool = require('../config/database');

    // Vérifier que la commande existe
    const [orderRows] = await pool.query('SELECT * FROM orders WHERE id = ?', [id]);
    if (orderRows.length === 0) {
      return res.status(404).json({ message: 'Commande non trouvée' });
    }

    const order = orderRows[0];

    // Vérifier que la commande n'est pas déjà annulée ou livrée
    if (order.status === 'cancelled' || order.status === 'delivered') {
      return res.status(400).json({
        message: order.status === 'cancelled' ? 'Cette commande est déjà annulée' : 'Cette commande est déjà livrée'
      });
    }

    // Annuler la commande
    await pool.query(
      'UPDATE orders SET status = ?, cancelled_at = NOW(), cancelled_by = ?, cancellation_reason = ? WHERE id = ?',
      ['cancelled', cancelled_by || 'admin', reason || 'Annulée par l\'administrateur', id]
    );

    // Créer une notification pour l'admin
    const { createNotification } = require('../services/notificationService');
    await createNotification({
      user_id: adminId,
      type: 'order_cancelled',
      title: 'Commande annulée',
      message: `La commande #${id} a été annulée par l'administrateur`,
      data: {
        order_id: id,
        reason: reason || 'Annulée par l\'administrateur',
        cancelled_by: cancelled_by || 'admin'
      }
    });

    // Envoyer une notification au vendeur si nécessaire
    if (order.shop_id) {
      const [shopRows] = await pool.query('SELECT seller_id FROM shops WHERE id = ?', [order.shop_id]);
      if (shopRows.length > 0) {
        await createNotification({
          user_id: shopRows[0].seller_id,
          type: 'order_cancelled',
          title: 'Commande annulée',
          message: `Votre commande #${id} a été annulée par l'administrateur`,
          data: {
            order_id: id,
            reason: reason || 'Annulée par l\'administrateur'
          }
        });
      }
    }

    // Envoyer une notification à l'acheteur
    if (order.buyer_id) {
      await createNotification({
        user_id: order.buyer_id,
        type: 'order_cancelled',
        title: 'Commande annulée',
        message: `Votre commande #${id} a été annulée`,
        data: {
          order_id: id,
          reason: reason || 'Annulée par l\'administrateur'
        }
      });
    }

    res.json({
      success: true,
      message: 'Commande annulée avec succès',
      order: {
        id: order.id,
        status: 'cancelled',
        cancelled_at: new Date(),
        cancelled_by: cancelled_by || 'admin',
        reason: reason || 'Annulée par l\'administrateur'
      }
    });

  } catch (error) {
    console.error('Erreur lors de l\'annulation de la commande:', error);
    res.status(500).json({ message: 'Erreur lors de l\'annulation de la commande' });
  }
});

/**
 * @swagger
 * /api/admin/reports:
 *   get:
 *     summary: Get all reports (SuperAdmin only)
 *     tags: [Admin Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [open, closed]
 *         description: Report status filter
 *       - in: query
 *         name: targetType
 *         schema:
 *           type: string
 *           enum: [user, shop, product]
 *         description: Target type filter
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
 *     responses:
 *       200:
 *         description: Reports retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/reports', authenticateToken, isSuperAdmin, getReports);

/**
 * @swagger
 * /api/admin/reports/{id}:
 *   get:
 *     summary: Get report details by ID (SuperAdmin only)
 *     tags: [Admin Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Report ID
 *     responses:
 *       200:
 *         description: Report details retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Report not found
 *       500:
 *         description: Server error
 */
router.get('/admin/reports/:id', authenticateToken, isSuperAdmin, getReportById);

/**
 * @swagger
 * /api/admin/reports/{id}:
 *   put:
 *     summary: Update report status (SuperAdmin only)
 *     tags: [Admin Reports]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Report ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [open, closed]
 *                 description: Report status
 *     responses:
 *       200:
 *         description: Report status updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Report not found
 *       500:
 *         description: Server error
 */
router.put('/admin/reports/:id', authenticateToken, isSuperAdmin, updateReportStatus);

/**
 * @swagger
 * /api/reports:
 *   post:
 *     summary: Create a new report
 *     tags: [Reports]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - target_id
 *               - target_type
 *               - reporter_role
 *               - reason
 *             properties:
 *               target_id:
 *                 type: integer
 *                 description: ID of the target being reported
 *               target_type:
 *                 type: string
 *                 enum: [user, shop, product, order]
 *                 description: Type of target being reported
 *               reporter_role:
 *                 type: string
 *                 enum: [buyer, seller, superadmin]
 *                 description: Role of the reporter
 *               reason:
 *                 type: string
 *                 description: Reason for report
 *               description:
 *                 type: string
 *                 description: Detailed description of the report
 *     responses:
 *       201:
 *         description: Report created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post('/reports', authenticateToken, createReport);

/**
 * @swagger
 * /api/admin/platform-stats:
 *   get:
 *     summary: Get platform statistics (SuperAdmin only)
 *     tags: [Admin Platform Stats]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date filter
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date filter
 *     responses:
 *       200:
 *         description: Platform statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/platform-stats', authenticateToken, isSuperAdmin, getPlatformStats);

/**
 * @swagger
 * /api/admin/platform-stats:
 *   put:
 *     summary: Update platform statistics (SuperAdmin only)
 *     tags: [Admin Platform Stats]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - date
 *               - total_users
 *               - total_orders
 *               - total_sales
 *               - total_ads
 *             properties:
 *               date:
 *                 type: string
 *                 format: date
 *                 description: Date
 *               total_users:
 *                 type: integer
 *                 description: Total users on this date
 *               total_orders:
 *                 type: integer
 *                 description: Total orders on this date
 *               total_sales:
 *                 type: number
 *                 format: decimal
 *                 description: Total sales on this date
 *               total_ads:
 *                 type: integer
 *                 description: Total ads on this date
 *     responses:
 *       200:
 *         description: Platform statistics updated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.put('/admin/platform-stats', authenticateToken, isSuperAdmin, updatePlatformStats);

/**
 * @swagger
 * /api/admin/campaigns/pending:
 *   get:
 *     summary: Get all pending campaigns (SuperAdmin only)
 *     tags: [Admin Campaigns]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Pending campaigns retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/campaigns/pending', authenticateToken, isSuperAdmin, getPendingCampaigns);

/**
 * @swagger
 * /api/admin/campaigns/{id}/approve:
 *   put:
 *     summary: Approve a campaign (SuperAdmin only)
 *     tags: [Admin Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Campaign ID
 *     responses:
 *       200:
 *         description: Campaign approved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Campaign not found
 *       500:
 *         description: Server error
 */
router.put('/admin/campaigns/:id/approve', authenticateToken, isSuperAdmin, approveCampaign);

/**
 * @swagger
 * /api/admin/campaigns/{id}/reject:
 *   put:
 *     summary: Reject a campaign (SuperAdmin only)
 *     tags: [Admin Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Campaign ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rejection_reason:
 *                 type: string
 *                 description: Reason for rejection
 *     responses:
 *       200:
 *         description: Campaign rejected successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Campaign not found
 *       500:
 *         description: Server error
 */
router.put('/admin/campaigns/:id/reject', authenticateToken, isSuperAdmin, rejectCampaign);

/**
 * @swagger
 * /api/admin/deliveries:
 *   get:
 *     summary: Get all deliveries (SuperAdmin only)
 *     tags: [Admin Deliveries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [assigned, picked_up, in_transit, delivered, failed]
 *         description: Delivery status filter
 *       - in: query
 *         name: delivery_person_id
 *         schema:
 *           type: integer
 *         description: Delivery person ID filter
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of items per page
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Offset for pagination
 *     responses:
 *       200:
 *         description: Deliveries retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/deliveries', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { status, delivery_person_id, limit = 50, offset = 0 } = req.query;
    const result = await getAllDeliveries({ status, delivery_person_id, limit, offset });

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error getting deliveries:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des livraisons' });
  }
});

/**
 * @swagger
 * /api/admin/deliveries/{id}/assign:
 *   put:
 *     summary: Assign delivery to a delivery person (SuperAdmin only)
 *     tags: [Admin Deliveries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Delivery ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - delivery_person_id
 *             properties:
 *               delivery_person_id:
 *                 type: integer
 *                 description: ID of the delivery person to assign
 *     responses:
 *       200:
 *         description: Delivery assigned successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       404:
 *         description: Delivery or delivery person not found
 *       500:
 *         description: Server error
 */
router.put('/admin/deliveries/:id/assign', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { delivery_person_id } = req.body;
    const adminId = req.user.id;

    const result = await assignDeliveryToPerson(parseInt(id), delivery_person_id, adminId);

    if (result.success) {
      res.json(result);
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error assigning delivery:', error);
    res.status(500).json({ message: 'Erreur lors de l\'assignation de la livraison' });
  }
});

/**
 * @swagger
 * /api/admin/delivery-personnel:
 *   get:
 *     summary: Get all available delivery personnel (SuperAdmin only)
 *     tags: [Admin Deliveries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Delivery personnel retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/delivery-personnel', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const result = await getDeliveryPersonnelWithWorkload();

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error getting delivery personnel:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération du personnel de livraison' });
  }
});

/**
 * @swagger
 * /api/admin/deliveries/create:
 *   post:
 *     summary: Create a manual delivery (SuperAdmin only)
 *     tags: [Admin Deliveries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - order_id
 *               - delivery_person_id
 *             properties:
 *               order_id:
 *                 type: integer
 *                 description: ID of the order
 *               delivery_person_id:
 *                 type: integer
 *                 description: ID of the delivery person
 *     responses:
 *       201:
 *         description: Delivery created successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       400:
 *         description: Invalid request data
 *       500:
 *         description: Server error
 */
router.post('/admin/deliveries/create', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { order_id, delivery_person_id } = req.body;
    const adminId = req.user.id;

    const result = await createManualDelivery(order_id, delivery_person_id, adminId);

    if (result.success) {
      res.status(201).json(result);
    } else {
      res.status(400).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error creating delivery:', error);
    res.status(500).json({ message: 'Erreur lors de la création de la livraison' });
  }
});

/**
 * @swagger
 * /api/admin/delivery-personnel:
 *   get:
 *     summary: Get all delivery personnel with their current workload (SuperAdmin only)
 *     tags: [Admin Delivery Personnel]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Delivery personnel retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/delivery-personnel', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const result = await getDeliveryPersonnelWithWorkload();

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error getting delivery personnel:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération du personnel de livraison' });
  }
});

/**
 * @swagger
 * /api/admin/orders/pending-delivery:
 *   get:
 *     summary: Get orders pending delivery assignment (SuperAdmin only)
 *     tags: [Admin Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Orders pending delivery retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/orders/pending-delivery', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const result = await getOrdersPendingDelivery();

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error getting orders pending delivery:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des commandes en attente de livraison' });
  }
});

/**
 * @swagger
 * /api/admin/deliveries/assign-to-order:
 *   post:
 *     summary: Assign a delivery person to an existing order (SuperAdmin only)
 *     tags: [Admin Deliveries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - order_id
 *               - delivery_person_id
 *             properties:
 *               order_id:
 *                 type: integer
 *                 description: ID of the order
 *               delivery_person_id:
 *                 type: integer
 *                 description: ID of the delivery person
 *               notes:
 *                 type: string
 *                 description: Optional delivery notes
 *     responses:
 *       201:
 *         description: Delivery assigned to order successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       400:
 *         description: Invalid request data
 *       500:
 *         description: Server error
 */
router.post('/admin/deliveries/assign-to-order', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { order_id, delivery_person_id, notes } = req.body;
    const adminId = req.user.id;

    // Validation des données requises
    if (!order_id || !delivery_person_id) {
      return res.status(400).json({ 
        message: 'Les champs order_id et delivery_person_id sont requis' 
      });
    }

    const result = await assignDeliveryToOrder(order_id, delivery_person_id, adminId, notes);

    if (result.success) {
      res.status(201).json(result);
    } else {
      // Si c'est une réassignation ou une information sur une livraison existante
      if (result.existingDelivery) {
        res.status(409).json({ 
          message: result.error,
          existingDelivery: result.existingDelivery,
          canReassign: true
        });
      } else {
        res.status(400).json({ message: result.error });
      }
    }
  } catch (error) {
    console.error('Error assigning delivery to order:', error);
    
    // Gestion d'erreurs plus spécifique
    if (error.message.includes('Cette commande a déjà une livraison assignée')) {
      res.status(409).json({ 
        message: error.message,
        canReassign: true
      });
    } else {
      res.status(500).json({ 
        message: 'Erreur lors de l\'assignation de la livraison à la commande',
        error: error.message
      });
    }
  }
});

/**
 * @swagger
 * /api/admin/orders/test-delivery-data:
 *   get:
 *     summary: Tester les données de livraison dans les commandes
 *     tags: [Admin - Orders]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Données de test récupérées avec succès
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/admin/orders/test-delivery-data', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const pool = require('../config/database');
    
    // Requête de test pour vérifier les données de livraison
    const [testData] = await pool.query(`
      SELECT 
        o.id as order_id,
        o.status as order_status,
        d.id as delivery_id,
        d.status as delivery_status,
        d.assigned_at,
        delivery_person.id as delivery_person_id,
        delivery_person.full_name as delivery_person_name,
        delivery_person.phone_number as delivery_person_phone
      FROM orders o
      LEFT JOIN deliveries d ON o.id = d.order_id
      LEFT JOIN users delivery_person ON d.delivery_person_id = delivery_person.id
      ORDER BY o.created_at DESC
      LIMIT 10
    `);
    
    res.status(200).json({
      success: true,
      testData,
      message: `Données de test récupérées pour ${testData.length} commandes`
    });
  } catch (error) {
    console.error('Erreur lors du test des données de livraison:', error);
    res.status(500).json({ 
      message: 'Erreur lors du test des données de livraison',
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/admin/deliveries/connection-stats:
 *   get:
 *     summary: Obtenir les statistiques de connexion des livreurs
 *     tags: [Admin - Deliveries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistiques de connexion récupérées avec succès
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/admin/deliveries/connection-stats', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { getConnectionStats } = require('../services/websocketService');
    const stats = getConnectionStats();
    
    res.status(200).json({
      success: true,
      connectionStats: stats,
      message: `Connexions actives: ${stats.total} total, ${stats.deliveries} livreurs, ${stats.admins} admins`
    });
  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques de connexion:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la récupération des statistiques de connexion',
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/admin/deliveries/reassign:
 *   post:
 *     summary: Réassigner une livraison existante à un autre livreur
 *     tags: [Admin - Deliveries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - order_id
 *               - new_delivery_person_id
 *             properties:
 *               order_id:
 *                 type: string
 *                 description: ID de la commande
 *               new_delivery_person_id:
 *                 type: string
 *                 description: ID du nouveau livreur
 *               notes:
 *                 type: string
 *                 description: Notes pour la réassignation
 *     responses:
 *       200:
 *         description: Livraison réassignée avec succès
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: Livraison non trouvée
 *       500:
 *         description: Server error
 */
router.post('/admin/deliveries/reassign', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { order_id, new_delivery_person_id, notes } = req.body;
    const adminId = req.user.id;

    // Validation des données requises
    if (!order_id || !new_delivery_person_id) {
      return res.status(400).json({ 
        message: 'Les champs order_id et new_delivery_person_id sont requis' 
      });
    }

    // Vérifier que la livraison existe
    const [deliveryRows] = await pool.query(
      `SELECT d.*, u.full_name as current_delivery_person_name
       FROM deliveries d 
       LEFT JOIN users u ON d.delivery_person_id = u.id 
       WHERE d.order_id = ?`,
      [order_id]
    );

    if (deliveryRows.length === 0) {
      return res.status(404).json({ 
        message: 'Aucune livraison trouvée pour cette commande' 
      });
    }

    const currentDelivery = deliveryRows[0];

    // Vérifier que le nouveau livreur existe et est un livreur
    const [newDeliveryPersonRows] = await pool.query(`
      SELECT u.*, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ? AND r.name = 'delivery'
    `, [new_delivery_person_id]);

    if (newDeliveryPersonRows.length === 0) {
      return res.status(400).json({ 
        message: 'Nouveau livreur non trouvé ou invalide' 
      });
    }

    const newDeliveryPerson = newDeliveryPersonRows[0];

    // Mettre à jour la livraison
    const reassignmentNotes = `Réassigné le ${new Date().toISOString()} par admin ID:${adminId} - ${notes || 'Réassignation'}`;
    
    await pool.query(
      'UPDATE deliveries SET delivery_person_id = ?, assigned_at = NOW(), notes = CONCAT(IFNULL(notes, ""), "\n", ?) WHERE order_id = ?',
      [new_delivery_person_id, reassignmentNotes, order_id]
    );

    res.status(200).json({
      success: true,
      message: `Livraison réassignée avec succès de ${currentDelivery.current_delivery_person_name || 'livreur précédent'} vers ${newDeliveryPerson.full_name}`,
      delivery: {
        id: currentDelivery.id,
        orderId: order_id,
        previousDeliveryPersonId: currentDelivery.delivery_person_id,
        previousDeliveryPersonName: currentDelivery.current_delivery_person_name,
        newDeliveryPersonId: new_delivery_person_id,
        newDeliveryPersonName: newDeliveryPerson.full_name,
        status: currentDelivery.status,
        reassignedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Error reassigning delivery:', error);
    res.status(500).json({ 
      message: 'Erreur lors de la réassignation de la livraison',
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/admin/deliveries/unassign:
 *   post:
 *     summary: Remove delivery assignment from an order (SuperAdmin only)
 *     tags: [Admin Deliveries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - order_id
 *             properties:
 *               order_id:
 *                 type: integer
 *                 description: ID of the order
 *               notes:
 *                 type: string
 *                 description: Optional notes for the unassignment
 *     responses:
 *       200:
 *         description: Delivery assignment removed successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       400:
 *         description: Invalid request data
 *       404:
 *         description: No delivery assignment found for this order
 *       500:
 *         description: Server error
 */
router.post('/admin/deliveries/unassign', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { order_id, notes } = req.body;
    const adminId = req.user.id;

    // Validation des données requises
    if (!order_id) {
      return res.status(400).json({ 
        message: 'Le champ order_id est requis' 
      });
    }

    const result = await unassignDeliveryFromOrder(order_id, adminId, notes);

    if (result.success) {
      res.status(200).json(result);
    } else {
      res.status(404).json({ 
        message: result.error 
      });
    }
  } catch (error) {
    console.error('Error unassigning delivery:', error);
    res.status(500).json({ 
      message: 'Erreur lors du retrait de l\'assignation de la livraison',
      error: error.message
    });
  }
});

/**
 * @swagger
 * /api/admin/deliveries/stats:
 *   get:
 *     summary: Get delivery statistics (SuperAdmin only)
 *     tags: [Admin Deliveries]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Delivery statistics retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/deliveries/stats', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const result = await getDeliveryStats();

    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error getting delivery stats:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des statistiques de livraison' });
  }
});

/**
 * @swagger
 * /api/admin/create-delivery:
 *   post:
 *     summary: Create a new delivery user (SuperAdmin only)
 *     tags: [Admin Delivery Personnel]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - full_name
 *               - email
 *               - phone_number
 *               - password
 *               - delivery_index
 *               - address
 *               - vehicle_type
 *             properties:
 *               full_name:
 *                 type: string
 *                 description: Full name of the delivery person
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address
 *               phone_number:
 *                 type: string
 *                 description: Phone number
 *               password:
 *                 type: string
 *                 description: Password
 *               delivery_index:
 *                 type: string
 *                 description: Unique delivery index
 *               address:
 *                 type: string
 *                 description: Base address
 *               vehicle_type:
 *                 type: string
 *                 enum: [moto, velo, voiture, camionnette, autre]
 *                 description: Type of vehicle
 *               notes:
 *                 type: string
 *                 description: Optional notes
 *     responses:
 *       201:
 *         description: Delivery user created successfully
 *       400:
 *         description: Invalid request data
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       409:
 *         description: Email or delivery index already exists
 *       500:
 *         description: Server error
 */
router.post('/admin/create-delivery', authenticateToken, isSuperAdmin, createDeliveryUser);

/**
 * @swagger
 * /api/admin/delivery-personnel/{id}/orders:
 *   get:
 *     summary: Get orders assigned to a specific delivery person (SuperAdmin only)
 *     tags: [Admin Delivery Personnel]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Delivery person ID
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/delivery-personnel/:id/orders', authenticateToken, isSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const deliveryPersonId = parseInt(id);

    // Récupérer les commandes assignées à ce livreur
    const orders = await prisma.order.findMany({
      where: {
        delivery_person_id: deliveryPersonId
      },
      include: {
        buyer: {
          select: {
            id: true,
            full_name: true,
            email: true,
            phone_number: true
          }
        },
        shop: {
          select: {
            id: true,
            name: true,
            address: true
          }
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                image: true
              }
            }
          }
        },
        deliveries: {
          select: {
            id: true,
            status: true,
            validation_code: true,
            assigned_at: true,
            total_products: true,
            collected_products: true,
            progress: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      }
    });

    res.json({
      success: true,
      orders: orders.map(order => ({
        id: order.id,
        orderNumber: `CMD-${order.id}`,
        buyer: order.buyer,
        shop: order.shop,
        total: order.total,
        status: order.status,
        payment_method: order.payment_method,
        shipping_address: order.shipping_address,
        created_at: order.created_at,
        items: order.items,
        delivery: order.deliveries[0] || null
      }))
    });
  } catch (error) {
    console.error('Error getting delivery person orders:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des commandes du livreur' });
  }
});

// ===== ROUTES DE NOTIFICATIONS =====

/**
 * @swagger
 * /api/admin/notifications:
 *   get:
 *     summary: Récupérer les notifications de l'administrateur
 *     tags: [Admin Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Nombre maximum de notifications à récupérer
 *       - in: query
 *         name: offset
 *         schema:
 *           type: integer
 *           default: 0
 *         description: Nombre de notifications à ignorer
 *       - in: query
 *         name: unreadOnly
 *         schema:
 *           type: boolean
 *           default: false
 *         description: Récupérer uniquement les notifications non lues
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         description: Filtrer par type de notification
 *     responses:
 *       200:
 *         description: Notifications récupérées avec succès
 *       401:
 *         description: Non autorisé
 *       500:
 *         description: Erreur serveur
 */
router.get('/admin/notifications', authenticateToken, isSuperAdmin, getNotifications);

/**
 * @swagger
 * /api/admin/notifications/unread-count:
 *   get:
 *     summary: Récupérer le nombre de notifications non lues
 *     tags: [Admin Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Compteur récupéré avec succès
 *       401:
 *         description: Non autorisé
 *       500:
 *         description: Erreur serveur
 */
router.get('/admin/notifications/unread-count', authenticateToken, isSuperAdmin, getUnreadCount);

/**
 * @swagger
 * /api/admin/notifications/{id}/read:
 *   put:
 *     summary: Marquer une notification comme lue
 *     tags: [Admin Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de la notification
 *     responses:
 *       200:
 *         description: Notification marquée comme lue
 *       401:
 *         description: Non autorisé
 *       404:
 *         description: Notification non trouvée
 *       500:
 *         description: Erreur serveur
 */
router.put('/admin/notifications/:id/read', authenticateToken, isSuperAdmin, markAsRead);

/**
 * @swagger
 * /api/admin/notifications/mark-all-read:
 *   put:
 *     summary: Marquer toutes les notifications comme lues
 *     tags: [Admin Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Toutes les notifications marquées comme lues
 *       401:
 *         description: Non autorisé
 *       500:
 *         description: Erreur serveur
 */
router.put('/admin/notifications/mark-all-read', authenticateToken, isSuperAdmin, markAllAsRead);


/**
 * @swagger
 * /api/admin/sellers/recharge:
 *   get:
 *     summary: Get all sellers with wallet info for recharge
 *     tags: [Admin Wallet]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search sellers by name, email or phone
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
 *           default: 20
 *         description: Items per page
 *     responses:
 *       200:
 *         description: Sellers retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 sellers:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: integer
 *                       name:
 *                         type: string
 *                       email:
 *                         type: string
 *                       phone:
 *                         type: string
 *                       wallet_balance:
 *                         type: number
 *                       shop_count:
 *                         type: integer
 *                       order_count:
 *                         type: integer
 *                       total_sales:
 *                         type: number
 *                 pagination:
 *                   type: object
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/admin/sellers/recharge', authenticateToken, isSuperAdmin, getSellersForRecharge);

/**
 * @swagger
 * /api/admin/sellers/recharge:
 *   post:
 *     summary: Recharge a seller's wallet
 *     tags: [Admin Wallet]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - seller_id
 *               - amount
 *             properties:
 *               seller_id:
 *                 type: integer
 *                 description: ID of the seller to recharge
 *               amount:
 *                 type: number
 *                 description: Amount to recharge (minimum 100 FCFA)
 *               reason:
 *                 type: string
 *                 description: Reason for the recharge
 *     responses:
 *       200:
 *         description: Seller wallet recharged successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     seller:
 *                       type: object
 *                     transaction:
 *                       type: object
 *       400:
 *         description: Invalid request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Seller not found
 *       500:
 *         description: Server error
 */
router.post('/admin/sellers/recharge', authenticateToken, isSuperAdmin, rechargeSellerWallet);

/**
 * @swagger
 * /api/admin/wallet/stats:
 *   get:
 *     summary: Get admin wallet statistics and transaction history
 *     tags: [Admin Wallet]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Admin wallet statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 stats:
 *                   type: object
 *                   properties:
 *                     balance:
 *                       type: number
 *                       description: Current admin wallet balance
 *                     total_commission_livraison:
 *                       type: number
 *                       description: Total delivery commission revenue
 *                     total_revenu_pub:
 *                       type: number
 *                       description: Total advertising revenue
 *                     total_retraits_vendeurs:
 *                       type: number
 *                       description: Total seller withdrawals
 *                     total_transactions:
 *                       type: integer
 *                       description: Total number of transactions
 *                     recent_transactions:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           type:
 *                             type: string
 *                             enum: [commission_livraison, revenu_pub, paiement_vendeur]
 *                           amount:
 *                             type: number
 *                           date:
 *                             type: string
 *                           seller_id:
 *                             type: string
 *                           seller_name:
 *                             type: string
 *                           status:
 *                             type: string
 *                             enum: [success, pending, failed]
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/wallet/stats', authenticateToken, isSuperAdmin, getAdminWalletStats);

/**
 * @swagger
 * /api/admin/wallet/delivery-commissions:
 *   get:
 *     summary: Get delivery commission history
 *     tags: [Admin Wallet]
 *     security:
 *       - bearerAuth: []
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
 *           default: 20
 *         description: Items per page
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date filter
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date filter
 *       - in: query
 *         name: sellerId
 *         schema:
 *           type: integer
 *         description: Filter by seller ID
 *     responses:
 *       200:
 *         description: Delivery commission history retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 commissions:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       amount:
 *                         type: number
 *                       date:
 *                         type: string
 *                       seller_id:
 *                         type: string
 *                       seller_name:
 *                         type: string
 *                       seller_email:
 *                         type: string
 *                       order_id:
 *                         type: string
 *                       order_total:
 *                         type: number
 *                       order_status:
 *                         type: string
 *                       order_date:
 *                         type: string
 *                       delivery_person_id:
 *                         type: string
 *                       delivery_person_name:
 *                         type: string
 *                       status:
 *                         type: string
 *                       description:
 *                         type: string
 *                 summary:
 *                   type: object
 *                   properties:
 *                     total_commissions:
 *                       type: integer
 *                     total_amount:
 *                       type: number
 *                     average_commission:
 *                       type: number
 *                     min_commission:
 *                       type: number
 *                     max_commission:
 *                       type: number
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     total_pages:
 *                       type: integer
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/wallet/delivery-commissions', authenticateToken, isSuperAdmin, getDeliveryCommissionHistory);

/**
 * @swagger
 * /api/admin/dashboard/category-chart:
 *   get:
 *     summary: Get sales data by category for charts (SuperAdmin only)
 *     tags: [Admin Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Category sales data retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 categories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       name:
 *                         type: string
 *                         description: Category name
 *                       value:
 *                         type: number
 *                         description: Total sales amount for the category
 *                       count:
 *                         type: integer
 *                         description: Number of items sold in the category
 *                       orders:
 *                         type: integer
 *                         description: Number of orders in the category
 *                 total_categories:
 *                   type: integer
 *                   description: Total number of categories
 *                 total_sales:
 *                   type: number
 *                   description: Total sales across all categories
 *                 total_orders:
 *                   type: integer
 *                   description: Total orders across all categories
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Access denied
 *       500:
 *         description: Server error
 */
router.get('/admin/dashboard/category-chart', authenticateToken, isSuperAdmin, getSalesByCategory);

module.exports = router;