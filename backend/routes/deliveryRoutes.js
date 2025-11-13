const express = require('express');
const router = express.Router();
const deliveryController = require('../controllers/deliveryController');
const { authenticateToken } = require('../middleware/auth');

// Middleware pour vérifier que l'utilisateur est un livreur ou un superadmin
const requireDelivery = (req, res, next) => {
  if (req.user.role !== 'delivery' && req.user.role !== 'superadmin') {
    return res.status(403).json({ message: 'Accès réservé aux livreurs et administrateurs' });
  }
  next();
};

router.get('/assigned', authenticateToken, requireDelivery, deliveryController.getAssignedDeliveries);
router.get('/:deliveryId/check-approval', authenticateToken, requireDelivery, deliveryController.checkSellerApproval);
router.post('/:deliveryId/request-approval', authenticateToken, requireDelivery, deliveryController.requestSellerApproval);
router.post('/:deliveryId/request-shop-approval', authenticateToken, requireDelivery, deliveryController.requestShopApproval);
router.post('/:deliveryId/approve-pickup', authenticateToken, deliveryController.approvePickup);
router.post('/:deliveryId/reject-pickup', authenticateToken, deliveryController.rejectPickup);
router.get('/:deliveryId', authenticateToken, requireDelivery, deliveryController.getDeliveryDetails);
router.put('/status', authenticateToken, requireDelivery, deliveryController.updateDeliveryStatus);

module.exports = router;