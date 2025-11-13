const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const {
  getPendingApprovals,
  approveCollection,
  getDeliveryHistory,
  approveAllCollections,
  getApprovalRequests,
  approvePickupRequest,
  rejectPickupRequest
} = require('../controllers/sellerApprovalController');

// Middleware pour vérifier que l'utilisateur est un vendeur
const requireSeller = (req, res, next) => {
  console.log('🔍 Vérification du rôle vendeur:', {
    role: req.user.role,
    role_name: req.user.role_name,
    userId: req.user.id
  });
  
  // Vérifier à la fois role et role_name pour compatibilité
  const userRole = req.user.role || req.user.role_name;
  
  if (userRole !== 'seller' && userRole !== 'superadmin') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les vendeurs peuvent accéder à cette fonctionnalité.' 
    });
  }
  next();
};

// Routes protégées par authentification et rôle vendeur
router.use(authenticateToken);
router.use(requireSeller);

// GET /api/seller/approvals/pending - Récupérer les approbations en attente
router.get('/pending', getPendingApprovals);

// POST /api/seller/approvals/approve - Approuver ou rejeter une collection
router.post('/approve', approveCollection);

// GET /api/seller/approvals/history - Récupérer l'historique des livraisons
router.get('/history', getDeliveryHistory);

// POST /api/seller/approvals/approve-all - Approuver toutes les collections d'une livraison
router.post('/approve-all', approveAllCollections);

// GET /api/seller/approval-requests - Récupérer les demandes de récupération en attente
router.get('/approval-requests', getApprovalRequests);

// POST /api/seller/approvals/approve-pickup - Approuver une demande de récupération
router.post('/approve-pickup', approvePickupRequest);

// POST /api/seller/approvals/reject-pickup - Refuser une demande de récupération
router.post('/reject-pickup', rejectPickupRequest);

module.exports = router;
