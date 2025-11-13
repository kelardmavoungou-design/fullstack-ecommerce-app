const jwt = require('jsonwebtoken');
const pool = require('../config/database');

// Middleware pour vérifier le jeton JWT
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: "Jeton d'accès requis" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Obtenir l'utilisateur depuis la base de données
    const [users] = await pool.query(`
      SELECT u.*, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ?
    `, [decoded.userId]);

    if (users.length === 0) {
      return res.status(401).json({ message: 'Jeton invalide' });
    }

    const user = users[0];

    // Vérifier que l'utilisateur est toujours activé
    if (!user.is_verified) {
      return res.status(403).json({ message: 'Votre compte a été désactivé. Veuillez contacter le service client.' });
    }

    // Formater l'utilisateur pour maintenir la compatibilité
    req.user = {
      id: user.id,
      full_name: user.full_name,
      email: user.email,
      phone_number: user.phone_number,
      role: user.role_name,
      role_id: user.role_id,
      is_verified: user.is_verified,
      avatar: user.avatar,
      google_id: user.google_id,
      facebook_id: user.facebook_id
    };

    next();
  } catch (error) {
    // Return 401 for expired tokens so frontend can refresh them
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Jeton expiré' });
    }

    // Return 403 for other token errors (invalid, malformed, etc.)
    return res.status(403).json({ message: 'Jeton invalide' });
  }
};

// Middleware pour vérifier si l'utilisateur est un acheteur
const isBuyer = (req, res, next) => {
  // Permettre l'accès au panier pour tous les rôles authentifiés
  // Les vendeurs et admins peuvent aussi avoir un panier
  if (!req.user || !req.user.role) {
    return res.status(403).json({ message: 'Accès refusé. Utilisateur non authentifié.' });
  }
  next();
};

// Middleware pour vérifier si l'utilisateur est un vendeur
const isSeller = (req, res, next) => {
  if (req.user.role !== 'seller' && req.user.role !== 'superadmin') {
    return res.status(403).json({ message: 'Accès refusé. Rôle de vendeur ou superadmin requis.' });
  }
  next();
};

// Middleware pour vérifier si l'utilisateur est un superadministrateur
const isSuperAdmin = (req, res, next) => {
  if (req.user.role !== 'superadmin') {
    return res.status(403).json({ message: 'Accès refusé. Rôle de SuperAdmin requis.' });
  }
  next();
};

// Middleware pour vérifier si l'utilisateur est soit un vendeur soit un superadministrateur
const isSellerOrSuperAdmin = (req, res, next) => {
  if (req.user.role !== 'seller' && req.user.role !== 'superadmin') {
    return res.status(403).json({ message: 'Accès refusé. Rôle de vendeur ou de SuperAdmin requis.' });
  }
  next();
};

module.exports = {
  authenticateToken,
  isBuyer,
  isSeller,
  isSuperAdmin,
  isSellerOrSuperAdmin
};