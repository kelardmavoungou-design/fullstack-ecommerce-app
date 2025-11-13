const prisma = require('../config/prisma');
const pool = require('../config/database');
const crypto = require('crypto');
const { notifyDeliveryParticipants, notifyAdminsNewOrder } = require('./websocketService');

// Générer un code de validation unique pour la livraison
const generateValidationCode = () => {
  return 'DEL' + crypto.randomBytes(4).toString('hex').toUpperCase();
};

// Générer un UUID pour les références
const generateUUID = () => {
  return crypto.randomUUID();
};

// 1️⃣ Création d'une commande avec attribution automatique à un livreur
const createOrderWithDelivery = async (orderData) => {
  const { buyer_id, shop_id, items, shipping_address, delivery_latitude, delivery_longitude } = orderData;

  try {
    // Calculer le total de la commande
    let total = 0;
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id }
      });
      if (!product) throw new Error(`Produit ${item.product_id} non trouvé`);
      total += parseFloat(product.price) * item.quantity;
    }

    // Créer la commande
    const order = await prisma.order.create({
      data: {
        buyer_id,
        shop_id,
        total,
        payment_method: 'mobile_money',
        shipping_address,
        delivery_latitude,
        delivery_longitude,
        status: 'paid' // On suppose que le paiement est déjà effectué
      }
    });

    // Créer les items de commande
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id }
      });

      await prisma.orderItem.create({
        data: {
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          price: product.price
        }
      });
    }

    // Trouver un livreur disponible (le plus proche ou avec le moins de livraisons)
    const availableDeliveryPerson = await prisma.user.findFirst({
      where: {
        role_id: 4, // delivery role
        // Ici on pourrait ajouter des filtres de disponibilité
      },
      orderBy: {
        deliveries: {
          _count: 'asc' // Le livreur avec le moins de livraisons
        }
      }
    });

    if (!availableDeliveryPerson) {
      throw new Error('Aucun livreur disponible');
    }

    // Créer la livraison avec tous les produits à collecter
    const validationCode = generateValidationCode();
    const delivery = await prisma.delivery.create({
      data: {
        order_id: order.id,
        delivery_person_id: availableDeliveryPerson.id,
        status: 'en_attente_approbation_vendeur',
        total_products: items.length,
        collected_products: 0,
        progress: 0,
        validation_code: validationCode,
        assigned_at: new Date()
      }
    });

    // Créer les entrées de collecte pour chaque produit
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id },
        include: { shop: true }
      });

      await prisma.deliveryProductCollection.create({
        data: {
          delivery_id: delivery.id,
          product_id: item.product_id,
          shop_id: product.shop_id,
          status: 'pending'
        }
      });
    }

    // Notifier le livreur (ici on pourrait envoyer une notification push/email)
    console.log(`Nouvelle livraison #${delivery.id} assignée au livreur ${availableDeliveryPerson.full_name}`);

    // Notifier les administrateurs de la nouvelle commande
    try {
      const buyer = await prisma.user.findUnique({ where: { id: buyer_id } });
      const shop = await prisma.shop.findUnique({ where: { id: shop_id } });
      
      if (buyer && shop) {
        notifyAdminsNewOrder({
          orderId: order.id,
          buyerName: buyer.full_name,
          shopName: shop.name,
          total: total
        });
      }
    } catch (notificationError) {
      console.error('Erreur lors de la notification admin:', notificationError);
      // Ne pas faire échouer la création de commande pour une erreur de notification
    }

    return {
      success: true,
      order,
      delivery,
      deliveryPerson: availableDeliveryPerson,
      validationCode
    };

  } catch (error) {
    console.error('Erreur lors de la création de la commande avec livraison:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// 2️⃣ Collecte des produits par le livreur
const collectProduct = async (deliveryId, productId, deliveryPersonId) => {
  try {
    // Vérifier que le livreur est bien assigné à cette livraison
    const delivery = await prisma.delivery.findFirst({
      where: {
        id: deliveryId,
        delivery_person_id: deliveryPersonId
      }
    });

    if (!delivery) {
      throw new Error('Livraison non trouvée ou non assignée à ce livreur');
    }

    // Vérifier que le produit a été approuvé par le vendeur
    const collectionCheck = await prisma.deliveryProductCollection.findFirst({
      where: {
        delivery_id: deliveryId,
        product_id: productId
      },
      include: {
        product: {
          select: {
            name: true
          }
        }
      }
    });

    if (!collectionCheck) {
      throw new Error('Produit non trouvé dans cette livraison');
    }

    if (collectionCheck.seller_approval_required && !collectionCheck.seller_approved_at) {
      throw new Error(`Le produit "${collectionCheck.product.name}" doit être approuvé par le vendeur avant la collecte`);
    }

    if (collectionCheck.status === 'rejected') {
      throw new Error(`Le produit "${collectionCheck.product.name}" a été rejeté par le vendeur`);
    }

    // Marquer le produit comme collecté
    const collection = await prisma.deliveryProductCollection.updateMany({
      where: {
        delivery_id: deliveryId,
        product_id: productId
      },
      data: {
        status: 'collected',
        collected_at: new Date(),
        collected_by: deliveryPersonId
      }
    });

    if (collection.count === 0) {
      throw new Error('Produit non trouvé dans cette livraison');
    }

    // Recalculer la progression
    const totalCollections = await prisma.deliveryProductCollection.count({
      where: { delivery_id: deliveryId }
    });

    const collectedCount = await prisma.deliveryProductCollection.count({
      where: {
        delivery_id: deliveryId,
        status: 'collected'
      }
    });

    const progress = (collectedCount / totalCollections) * 100;

    // Mettre à jour la livraison
    let newStatus = delivery.status;
    if (collectedCount === totalCollections && delivery.status === 'collecte_en_cours') {
      newStatus = 'en_route';
    } else if (collectedCount > 0 && delivery.status === 'en_attente') {
      newStatus = 'collecte_en_cours';
    }

    await prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        collected_products: collectedCount,
        progress: progress,
        status: newStatus,
        ...(newStatus === 'en_route' && { picked_up_at: new Date() })
      }
    });

    // Notifier le client et les admins
    const order = await prisma.order.findUnique({
      where: { id: delivery.order_id },
      include: { buyer: true }
    });

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { shop: true }
    });

    console.log(`Produit ${productId} collecté - Progression: ${collectedCount}/${totalCollections} (${progress.toFixed(1)}%)`);

    // Envoyer notification WebSocket pour la collecte de produit
    notifyDeliveryParticipants(deliveryId, 'product-collected', {
      deliveryId,
      productName: product.name,
      progress: collectedCount,
      total: totalCollections,
      deliveryPersonName: delivery.delivery_person.full_name,
      shopName: product.shop.name
    });

    if (newStatus === 'en_route') {
      console.log(`Tous les produits collectés - Livraison #${deliveryId} en route vers ${order.buyer.full_name}`);

      // Notifier que la livraison est prête pour le départ
      notifyDeliveryParticipants(deliveryId, 'delivery-ready', {
        deliveryId,
        deliveryPersonName: delivery.delivery_person.full_name,
        totalProducts: totalCollections
      });
    }

    return {
      success: true,
      progress: progress,
      collectedCount,
      totalCount: totalCollections,
      status: newStatus
    };

  } catch (error) {
    console.error('Erreur lors de la collecte du produit:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// 3️⃣ Démarrer le suivi GPS en temps réel
const startGPSTracking = async (deliveryId, deliveryPersonId) => {
  try {
    // Vérifier que la livraison est en cours
    const delivery = await prisma.delivery.findFirst({
      where: {
        id: deliveryId,
        delivery_person_id: deliveryPersonId,
        status: 'en_route'
      }
    });

    if (!delivery) {
      throw new Error('Livraison non trouvée ou pas en statut "en_route"');
    }

    // Activer le suivi GPS
    await prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        is_gps_active: true
      }
    });

    console.log(`Suivi GPS activé pour la livraison #${deliveryId}`);
    return { success: true };

  } catch (error) {
    console.error('Erreur lors du démarrage du suivi GPS:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// 4️⃣ Enregistrer une position GPS
const recordGPSPosition = async (deliveryId, orderId, deliveryPersonId, latitude, longitude, accuracy = null, speed = null, heading = null) => {
  try {
    // Créer l'entrée de suivi GPS
    const tracking = await prisma.deliveryTracking.create({
      data: {
        delivery_id: deliveryId,
        order_id: orderId,
        delivery_person_id: deliveryPersonId,
        latitude,
        longitude,
        accuracy,
        speed,
        heading
      }
    });

    console.log(`Position GPS enregistrée pour livraison #${deliveryId}: ${latitude}, ${longitude}`);
    return { success: true, tracking };

  } catch (error) {
    console.error('Erreur lors de l\'enregistrement GPS:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// 5️⃣ Valider la livraison avec QR code
const validateDelivery = async (deliveryId, validationCode, scannedBy) => {
  try {
    // Trouver la livraison
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId },
      include: {
        order: {
          include: { buyer: true }
        }
      }
    });

    if (!delivery) {
      throw new Error('Livraison non trouvée');
    }

    // Vérifier le code de validation
    if (delivery.validation_code !== validationCode) {
      throw new Error('Code de validation incorrect');
    }

    // Vérifier que tous les produits ont été collectés
    if (delivery.collected_products !== delivery.total_products) {
      throw new Error('Tous les produits n\'ont pas été collectés');
    }

    // Marquer la livraison comme terminée
    await prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        status: 'livr_', // Prisma enum value for 'livré'
        delivered_at: new Date(),
        is_gps_active: false // Arrêter le suivi GPS
      }
    });

    // Mettre à jour le statut de la commande
    await prisma.order.update({
      where: { id: delivery.order_id },
      data: {
        status: 'delivered',
        is_delivered: true
      }
    });

    console.log(`Livraison #${deliveryId} validée avec succès pour ${delivery.order.buyer.full_name}`);

    // Notifier que la livraison est terminée
    notifyDeliveryParticipants(deliveryId, 'delivery-completed', {
      deliveryId,
      deliveryPersonName: delivery.delivery_person.full_name,
      buyerName: delivery.order.buyer.full_name
    });

    return {
      success: true,
      delivery,
      message: 'Livraison validée avec succès'
    };

  } catch (error) {
    console.error('Erreur lors de la validation de livraison:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Obtenir les détails complets d'une livraison
const getDeliveryDetails = async (deliveryId, userId, userRole) => {
  try {
    let delivery;

    if (userRole === 'delivery') {
      // Pour les livreurs, vérifier qu'ils sont assignés
      delivery = await prisma.delivery.findFirst({
        where: {
          id: deliveryId,
          delivery_person_id: userId
        },
        include: {
          order: {
            include: {
              buyer: true,
              items: {
                include: { product: true }
              }
            }
          },
          productCollections: {
            include: {
              product: true,
              shop: true,
              collector: true
            }
          },
          tracking: {
            orderBy: { timestamp: 'desc' },
            take: 10 // Dernières 10 positions
          },
          delivery_person: true
        }
      });
    } else {
      // Pour les admins ou autres rôles
      delivery = await prisma.delivery.findUnique({
        where: { id: deliveryId },
        include: {
          order: {
            include: {
              buyer: true,
              items: {
                include: { product: true }
              }
            }
          },
          productCollections: {
            include: {
              product: true,
              shop: true,
              collector: true
            }
          },
          tracking: {
            orderBy: { timestamp: 'desc' },
            take: 10
          },
          delivery_person: true
        }
      });
    }

    if (!delivery) {
      throw new Error('Livraison non trouvée ou accès non autorisé');
    }

    return {
      success: true,
      delivery
    };

  } catch (error) {
    console.error('Erreur lors de la récupération des détails de livraison:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Obtenir les livraisons d'un livreur
const getDeliveriesForPerson = async (deliveryPersonId, status = null) => {
  try {
    const where = {
      delivery_person_id: deliveryPersonId,
      ...(status && { status })
    };

    const deliveries = await prisma.delivery.findMany({
      where,
      include: {
        order: {
          include: {
            buyer: true,
            items: {
              include: { product: true }
            }
          }
        },
        productCollections: {
          include: {
            product: true,
            shop: true
          }
        }
      },
      orderBy: { assigned_at: 'desc' }
    });

    return {
      success: true,
      deliveries
    };

  } catch (error) {
    console.error('Erreur lors de la récupération des livraisons:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Obtenir tous les livreurs avec leur charge de travail actuelle
const getDeliveryPersonnelWithWorkload = async () => {
  try {
    // Récupérer tous les utilisateurs avec le rôle delivery (role_id = 4)
    const deliveryPersonnel = await prisma.user.findMany({
      where: {
        role_id: 4 // delivery role
      },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone_number: true,
        created_at: true
      },
      orderBy: {
        full_name: 'asc'
      }
    });

    // Récupérer les livraisons actives séparément
    const activeDeliveries = await prisma.delivery.findMany({
      where: {
        status: {
          in: ['en_attente', 'collecte_en_cours', 'en_route']
        }
      },
      select: {
        id: true,
        delivery_person_id: true,
        status: true
      }
    });

    // Calculer la disponibilité pour chaque livreur
    const personnelWithAvailability = deliveryPersonnel.map(person => {
      // Compter les livraisons actives pour ce livreur
      const personActiveDeliveries = activeDeliveries.filter(delivery => 
        delivery.delivery_person_id === person.id
      );
      
      const activeDeliveriesCount = personActiveDeliveries.length;
      let availability = 'available';

      if (activeDeliveriesCount >= 5) {
        availability = 'overloaded';
      } else if (activeDeliveriesCount >= 3) {
        availability = 'busy';
      }

      return {
        id: person.id.toString(),
        full_name: person.full_name,
        email: person.email,
        phone_number: person.phone_number,
        active_deliveries: activeDeliveriesCount,
        availability: availability
      };
    });

    return {
      success: true,
      deliveryPersonnel: personnelWithAvailability
    };

  } catch (error) {
    console.error('Erreur lors de la récupération du personnel de livraison:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Admin functions for delivery management
const assignDeliveryToPerson = async (deliveryId, deliveryPersonId, adminId) => {
  try {
    // Vérifier que la livraison existe
    const delivery = await prisma.delivery.findUnique({
      where: { id: deliveryId }
    });

    if (!delivery) {
      throw new Error('Livraison non trouvée');
    }

    // Vérifier que le livreur existe et a le rôle delivery
    const deliveryPerson = await prisma.user.findFirst({
      where: {
        id: deliveryPersonId,
        role_id: 4 // delivery role
      }
    });

    if (!deliveryPerson) {
      throw new Error('Livreur non trouvé ou rôle invalide');
    }

    // Mettre à jour l'assignation
    const updatedDelivery = await prisma.delivery.update({
      where: { id: deliveryId },
      data: {
        delivery_person_id: deliveryPersonId,
        assigned_at: new Date(),
        status: 'en_attente'
      },
      include: {
        order: {
          include: {
            buyer: true,
            items: {
              include: { product: true }
            }
          }
        },
        delivery_person: true
      }
    });

    console.log(`Livraison #${deliveryId} réassignée au livreur ${deliveryPerson.full_name} par admin ${adminId}`);

    return {
      success: true,
      delivery: updatedDelivery,
      message: `Livraison assignée à ${deliveryPerson.full_name}`
    };

  } catch (error) {
    console.error('Erreur lors de l\'assignation de livraison:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

const getAllDeliveries = async (filters = {}) => {
  try {
    const { status, delivery_person_id, limit = 50, offset = 0 } = filters;

    const where = {};
    if (status) where.status = status;
    if (delivery_person_id) where.delivery_person_id = delivery_person_id;

    const deliveries = await prisma.delivery.findMany({
      where,
      include: {
        order: {
          include: {
            buyer: true,
            shop: true,
            items: {
              include: { product: true }
            }
          }
        },
        delivery_person: true,
        productCollections: {
          include: {
            product: true,
            shop: true
          }
        }
      },
      orderBy: { assigned_at: 'desc' },
      take: parseInt(limit),
      skip: parseInt(offset)
    });

    const total = await prisma.delivery.count({ where });

    return {
      success: true,
      deliveries,
      total,
      pagination: {
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: offset + deliveries.length < total
      }
    };

  } catch (error) {
    console.error('Erreur lors de la récupération des livraisons:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

const getAvailableDeliveryPersonnel = async () => {
  try {
    const deliveryPersonnel = await prisma.user.findMany({
      where: {
        role_id: 4, // delivery role
        is_verified: true
      },
      select: {
        id: true,
        full_name: true,
        email: true,
        phone_number: true,
        _count: {
          select: {
            deliveries: {
              where: {
                status: {
                  in: ['assigned', 'picked_up', 'in_transit']
                }
              }
            }
          }
        }
      },
      orderBy: {
        deliveries: {
          _count: 'asc' // Moins de livraisons actives en premier
        }
      }
    });

    // Calculer la charge de travail pour chaque livreur
    const personnelWithWorkload = deliveryPersonnel.map(person => ({
      id: person.id,
      full_name: person.full_name,
      email: person.email,
      phone_number: person.phone_number,
      active_deliveries: person._count.deliveries,
      availability: person._count.deliveries < 5 ? 'available' : person._count.deliveries < 10 ? 'busy' : 'overloaded'
    }));

    return {
      success: true,
      personnel: personnelWithWorkload
    };

  } catch (error) {
    console.error('Erreur lors de la récupération des livreurs:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

const createManualDelivery = async (orderId, deliveryPersonId, adminId) => {
  try {
    // Vérifier que la commande existe
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { product: true } } }
    });

    if (!order) {
      throw new Error('Commande non trouvée');
    }

    // Vérifier qu'il n'y a pas déjà une livraison pour cette commande
    const existingDelivery = await prisma.delivery.findFirst({
      where: { order_id: orderId }
    });

    if (existingDelivery) {
      throw new Error('Une livraison existe déjà pour cette commande');
    }

    // Créer la livraison manuellement
    const validationCode = generateValidationCode();
    const delivery = await prisma.delivery.create({
      data: {
        order_id: orderId,
        delivery_person_id: deliveryPersonId,
        status: 'en_attente',
        total_products: order.items.length,
        collected_products: 0,
        progress: 0,
        validation_code: validationCode,
        assigned_at: new Date()
      },
      include: {
        order: {
          include: {
            buyer: true,
            items: { include: { product: true } }
          }
        },
        delivery_person: true
      }
    });

    // Créer les entrées de collecte pour chaque produit
    for (const item of order.items) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id },
        include: { shop: true }
      });

      await prisma.deliveryProductCollection.create({
        data: {
          delivery_id: delivery.id,
          product_id: item.product_id,
          shop_id: product.shop_id,
          status: 'pending'
        }
      });
    }

    console.log(`Livraison manuelle créée #${delivery.id} pour commande #${orderId} par admin ${adminId}`);

    return {
      success: true,
      delivery,
      validationCode,
      message: 'Livraison créée avec succès'
    };

  } catch (error) {
    console.error('Erreur lors de la création de livraison manuelle:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

const getDeliveryStats = async () => {
  try {
    const stats = await prisma.delivery.groupBy({
      by: ['status'],
      _count: {
        id: true
      }
    });

    const totalDeliveries = await prisma.delivery.count();
    const activeDeliveries = await prisma.delivery.count({
      where: {
        status: {
          in: ['assigned', 'picked_up', 'in_transit']
        }
      }
    });

    const deliveryPersonnelCount = await prisma.user.count({
      where: { role_id: 4 }
    });

    return {
      success: true,
      stats: {
        total_deliveries: totalDeliveries,
        active_deliveries: activeDeliveries,
        delivery_personnel: deliveryPersonnelCount,
        status_breakdown: stats.reduce((acc, stat) => {
          acc[stat.status] = stat._count.id;
          return acc;
        }, {})
      }
    };

  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Créer une livraison complète depuis zéro (commande + livraison)
const createCompleteDelivery = async (deliveryData, adminId) => {
  const {
    buyer_id,
    shop_id,
    items,
    shipping_address,
    delivery_latitude,
    delivery_longitude,
    delivery_person_id,
    notes
  } = deliveryData;

  try {
    // Calculer le total de la commande
    let total = 0;
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id }
      });
      if (!product) throw new Error(`Produit ${item.product_id} non trouvé`);
      total += parseFloat(product.price) * item.quantity;
    }

    // Créer la commande
    const order = await prisma.order.create({
      data: {
        buyer_id,
        shop_id,
        total,
        payment_method: 'mobile_money',
        shipping_address,
        delivery_latitude,
        delivery_longitude,
        status: 'paid', // On suppose que le paiement est déjà effectué
        notes: notes || null
      }
    });

    // Créer les items de commande
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id }
      });

      await prisma.orderItem.create({
        data: {
          order_id: order.id,
          product_id: item.product_id,
          quantity: item.quantity,
          price: product.price
        }
      });
    }

    // Créer la livraison avec le livreur spécifié
    const validationCode = generateValidationCode();
    const delivery = await prisma.delivery.create({
      data: {
        order_id: order.id,
        delivery_person_id: delivery_person_id,
        status: 'en_attente',
        total_products: items.length,
        collected_products: 0,
        progress: 0,
        validation_code: validationCode,
        assigned_at: new Date(),
        notes: notes || null
      },
      include: {
        order: {
          include: {
            buyer: true,
            shop: true,
            items: { include: { product: true } }
          }
        },
        delivery_person: true
      }
    });

    // Créer les entrées de collecte pour chaque produit
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id },
        include: { shop: true }
      });

      await prisma.deliveryProductCollection.create({
        data: {
          delivery_id: delivery.id,
          product_id: item.product_id,
          shop_id: product.shop_id,
          status: 'pending'
        }
      });
    }

    console.log(`Livraison complète créée #${delivery.id} pour commande #${order.id} par admin ${adminId}`);

    // Notifier les administrateurs de la nouvelle commande
    try {
      const buyer = await prisma.user.findUnique({ where: { id: buyer_id } });
      const shop = await prisma.shop.findUnique({ where: { id: shop_id } });
      
      if (buyer && shop) {
        notifyAdminsNewOrder({
          orderId: order.id,
          buyerName: buyer.full_name,
          shopName: shop.name,
          total: total
        });
      }
    } catch (notificationError) {
      console.error('Erreur lors de la notification admin:', notificationError);
      // Ne pas faire échouer la création de commande pour une erreur de notification
    }

    return {
      success: true,
      order,
      delivery,
      validationCode,
      message: 'Livraison créée avec succès'
    };

  } catch (error) {
    console.error('Erreur lors de la création de livraison complète:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Récupérer les commandes en attente d'assignation de livraison
const getOrdersPendingDelivery = async () => {
  try {
    // Utiliser une requête SQL brute pour éviter les problèmes de jointure avec Prisma
    const orders = await prisma.$queryRaw`
      SELECT
        o.id, o.buyer_id, o.shop_id, o.delivery_person_id, o.status, o.total,
        o.payment_method, o.shipping_address, o.delivery_code, o.is_delivered,
        o.delivery_latitude, o.delivery_longitude, o.created_at,
        u.id as buyer_id, u.full_name as buyer_name, u.email as buyer_email, u.phone_number as buyer_phone,
        s.id as shop_id, s.name as shop_name, s.address as shop_address, s.latitude as shop_latitude, s.longitude as shop_longitude
      FROM orders o
      LEFT JOIN users u ON o.buyer_id = u.id
      LEFT JOIN shops s ON o.shop_id = s.id
      WHERE (
        (o.payment_method = 'cash_on_delivery' AND o.delivery_person_id IS NULL AND NOT EXISTS(
          SELECT 1 FROM deliveries d WHERE d.order_id = o.id
        ))
        OR
        (o.status = 'pending' AND o.delivery_person_id IS NULL AND NOT EXISTS(
          SELECT 1 FROM deliveries d WHERE d.order_id = o.id
        ))
      )
      AND u.id IS NOT NULL  -- S'assurer que l'acheteur existe
      ORDER BY o.created_at DESC
    `;

    // Récupérer les items pour chaque commande
    const orderIds = orders.map(order => order.id);
    if (orderIds.length === 0) {
      return {
        success: true,
        orders: []
      };
    }

    // Utiliser Prisma pour récupérer les items
    const items = await prisma.orderItem.findMany({
      where: {
        order_id: {
          in: orderIds
        }
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            image: true
          }
        }
      }
    });

    // Grouper les items par commande
    const itemsByOrder = items.reduce((acc, item) => {
      if (!acc[item.order_id]) {
        acc[item.order_id] = [];
      }
      acc[item.order_id].push({
        product_id: item.product_id,
        product_name: item.product.name,
        quantity: item.quantity,
        price: item.price,
        total: parseFloat(item.price) * item.quantity
      });
      return acc;
    }, {});

    // Formater les résultats
    const formattedOrders = orders.map(order => ({
      id: order.id,
      buyer: {
        id: order.buyer_id,
        full_name: order.buyer_name,
        email: order.buyer_email,
        phone_number: order.buyer_phone
      },
      shop: {
        id: order.shop_id,
        name: order.shop_name,
        address: order.shop_address,
        latitude: order.shop_latitude,
        longitude: order.shop_longitude
      },
      items: itemsByOrder[order.id] || [],
      total: parseFloat(order.total),
      shipping_address: order.shipping_address,
      delivery_latitude: order.delivery_latitude,
      delivery_longitude: order.delivery_longitude,
      created_at: order.created_at
    }));

    return {
      success: true,
      orders: formattedOrders
    };

  } catch (error) {
    console.error('Erreur lors de la récupération des commandes en attente:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Assigner un livreur à une commande existante
const assignDeliveryToOrder = async (orderId, deliveryPersonId, adminId, notes = null) => {
  try {
    console.log('assignDeliveryToOrder appelé avec:', { orderId, deliveryPersonId, adminId, notes });
    
    // Vérifier que la commande existe et n'a pas déjà de livraison
    const [orderRows] = await pool.query(`
      SELECT o.*, 
             u.full_name as buyer_name, 
             u.email as buyer_email, 
             u.phone_number as buyer_phone,
             s.name as shop_name,
             s.address as shop_address
      FROM orders o
      LEFT JOIN users u ON o.buyer_id = u.id
      LEFT JOIN shops s ON o.shop_id = s.id
      WHERE o.id = ?
    `, [orderId]);
    
    console.log('Résultat de la requête commande:', { orderRowsCount: orderRows.length, orderRows });

    if (orderRows.length === 0) {
      throw new Error('Commande non trouvée');
    }

    const order = orderRows[0];

    // Vérifier s'il y a déjà une livraison pour cette commande
    const [deliveryRows] = await pool.query(
      `SELECT d.*, u.full_name as delivery_person_name, u.phone_number as delivery_person_phone
       FROM deliveries d 
       LEFT JOIN users u ON d.delivery_person_id = u.id 
       WHERE d.order_id = ?`,
      [orderId]
    );

    if (deliveryRows.length > 0) {
      const existingDelivery = deliveryRows[0];
      
      // Si c'est le même livreur, retourner un message informatif
      if (existingDelivery.delivery_person_id == deliveryPersonId) {
        return {
          success: false,
          error: `Cette commande est déjà assignée au livreur ${existingDelivery.delivery_person_name || 'inconnu'}`,
          existingDelivery: {
            id: existingDelivery.id,
            deliveryPersonName: existingDelivery.delivery_person_name,
            deliveryPersonPhone: existingDelivery.delivery_person_phone,
            status: existingDelivery.status,
            assignedAt: existingDelivery.assigned_at
          }
        };
      }
      
      // Si c'est un autre livreur, permettre la réassignation
      console.log(`Réassignation de la commande ${orderId} du livreur ${existingDelivery.delivery_person_name} vers le nouveau livreur`);
      
      // Mettre à jour la livraison existante avec le nouveau livreur
      await pool.query(
        'UPDATE deliveries SET delivery_person_id = ?, assigned_at = NOW(), notes = CONCAT(IFNULL(notes, ""), "\nRéassigné le ", NOW(), " par admin ID:", ?, " - ", ?) WHERE order_id = ?',
        [deliveryPersonId, adminId, notes || 'Réassignation', orderId]
      );
      
      return {
        success: true,
        message: `Livraison réassignée avec succès du livreur ${existingDelivery.delivery_person_name} vers le nouveau livreur`,
        delivery: {
          id: existingDelivery.id,
          orderId: orderId,
          deliveryPersonId: deliveryPersonId,
          status: existingDelivery.status,
          reassigned: true,
          previousDeliveryPerson: existingDelivery.delivery_person_name
        }
      };
    }

    // Autoriser les commandes payées en espèces ou non payées (pending)
    if (order.status !== 'paid' && order.payment_method !== 'cash_on_delivery' && order.status !== 'pending') {
      throw new Error('Seules les commandes payées, payées en espèces ou en attente peuvent recevoir une livraison');
    }

    // Vérifier que le livreur existe et est disponible
    const [deliveryPersonRows] = await pool.query(`
      SELECT u.*, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ? AND r.name = 'delivery'
    `, [deliveryPersonId]);

    if (deliveryPersonRows.length === 0) {
      throw new Error('Livreur non trouvé ou invalide');
    }

    const deliveryPerson = deliveryPersonRows[0];

    // Commencer une transaction
    await pool.query('START TRANSACTION');

    try {
      // Créer la livraison pour cette commande
      const validationCode = generateValidationCode();
      const [deliveryResult] = await pool.query(`
        INSERT INTO deliveries (
          order_id, 
          delivery_person_id, 
          status, 
          validation_code, 
          assigned_at, 
          notes, 
          total_products, 
          collected_products, 
          progress
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        orderId,
        deliveryPersonId,
        'pending', // Statut initial: en attente que le livreur demande l'approbation
        validationCode,
        new Date(),
        notes || null,
        0, // total_products sera calculé plus tard
        0, // collected_products
        0  // progress
      ]);

      const deliveryId = deliveryResult.insertId;

      // Récupérer les produits de la commande
      const [orderItems] = await pool.query(`
        SELECT oi.*, p.shop_id
        FROM order_items oi
        JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
      `, [orderId]);

      // Créer les entrées de collecte pour chaque produit
      for (const item of orderItems) {
        await pool.query(`
          INSERT INTO delivery_product_collections (
            delivery_id,
            product_id,
            shop_id,
            status,
            seller_approval_required
          ) VALUES (?, ?, ?, ?, ?)
        `, [deliveryId, item.product_id, item.shop_id, 'pending', true]);
      }

      // Mettre à jour le nombre total de produits dans la livraison
      await pool.query(`
        UPDATE deliveries 
        SET total_products = ?
        WHERE id = ?
      `, [orderItems.length, deliveryId]);

      // Mettre à jour le statut de la commande
      await pool.query(`
        UPDATE orders 
        SET status = 'assigned', delivery_person_id = ?
        WHERE id = ?
      `, [deliveryPersonId, orderId]);

      // Valider la transaction
      await pool.query('COMMIT');

      // Récupérer la livraison créée
      const [newDeliveryRows] = await pool.query(`
        SELECT * FROM deliveries WHERE id = ?
      `, [deliveryId]);

      const delivery = newDeliveryRows[0];

      console.log(`Livraison assignée #${delivery.id} pour commande #${orderId} par admin ${adminId}`);

      // Vérifier si le livreur est connecté et notifier
      try {
        const { notifyUser, isUserConnected, getConnectionStats } = require('./websocketService');
        
        // Afficher les statistiques de connexion pour le débogage
        const connectionStats = getConnectionStats();
        console.log(`📊 Connexions actives: ${connectionStats.total} total, ${connectionStats.deliveries} livreurs, ${connectionStats.admins} admins`);
        
        if (isUserConnected(deliveryPersonId)) {
          const notificationSent = notifyUser(deliveryPersonId, 'delivery-assigned', {
            deliveryId: delivery.id,
            orderId: order.id,
            orderNumber: `CMD-${order.id}`,
            buyerName: order.buyer_name,
            shopName: order.shop_name,
            total: order.total,
            shippingAddress: order.shipping_address,
            validationCode: validationCode,
            assignedAt: new Date().toISOString()
          });
          
          if (notificationSent) {
            console.log(`📱 Notification envoyée au livreur ${deliveryPersonId} pour la livraison #${delivery.id}`);
          } else {
            console.warn(`⚠️ Échec d'envoi de notification au livreur ${deliveryPersonId} pour la livraison #${delivery.id}`);
          }
        } else {
          console.warn(`⚠️ Livreur ${deliveryPersonId} non connecté - notification non envoyée pour la livraison #${delivery.id}`);
          console.warn(`💡 Le livreur doit se connecter à l'interface de livraison pour recevoir les notifications`);
        }
      } catch (notificationError) {
        console.error('Erreur lors de la notification du livreur:', notificationError);
        // Ne pas faire échouer l'assignation pour une erreur de notification
      }

      return {
        success: true,
        delivery,
        order: {
          id: order.id,
          buyer: {
            full_name: order.buyer_name,
            email: order.buyer_email,
            phone_number: order.buyer_phone
          },
          shop: {
            name: order.shop_name,
            address: order.shop_address
          },
          total: order.total,
          shipping_address: order.shipping_address
        },
        validationCode,
        message: 'Livraison assignée avec succès'
      };

    } catch (error) {
      // Annuler la transaction en cas d'erreur
      await pool.query('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('Erreur lors de l\'assignation de livraison:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Retirer l'assignation d'un livreur d'une commande
const unassignDeliveryFromOrder = async (orderId, adminId, notes = null) => {
  try {
    console.log('unassignDeliveryFromOrder appelé avec:', { orderId, adminId, notes });
    
    // Vérifier que la commande existe
    const [orderRows] = await pool.query(`
      SELECT o.*, 
             u.full_name as buyer_name, 
             u.email as buyer_email, 
             u.phone_number as buyer_phone
      FROM orders o
      LEFT JOIN users u ON o.buyer_id = u.id
      WHERE o.id = ?
    `, [orderId]);
    
    if (orderRows.length === 0) {
      throw new Error('Commande non trouvée');
    }

    const order = orderRows[0];

    // Vérifier s'il y a une livraison assignée pour cette commande
    const [deliveryRows] = await pool.query(`
      SELECT d.*, u.full_name as delivery_person_name, u.phone_number as delivery_person_phone
      FROM deliveries d 
      LEFT JOIN users u ON d.delivery_person_id = u.id 
      WHERE d.order_id = ?
    `, [orderId]);

    if (deliveryRows.length === 0) {
      return {
        success: false,
        error: 'Aucune livraison assignée pour cette commande'
      };
    }

    const existingDelivery = deliveryRows[0];
    
    // Supprimer la livraison assignée
    await pool.query('DELETE FROM deliveries WHERE order_id = ?', [orderId]);
    
    // Mettre à jour le statut de la commande vers "pending" si elle était "assigned"
    if (order.status === 'assigned') {
      await pool.query('UPDATE orders SET status = ? WHERE id = ?', ['pending', orderId]);
    }
    
    console.log(`Assignation retirée avec succès pour la commande ${orderId}`);
    
    return {
      success: true,
      message: `Assignation retirée avec succès du livreur ${existingDelivery.delivery_person_name || 'inconnu'}`,
      removedDelivery: {
        id: existingDelivery.id,
        orderId: orderId,
        deliveryPersonName: existingDelivery.delivery_person_name,
        deliveryPersonPhone: existingDelivery.delivery_person_phone,
        removedAt: new Date().toISOString(),
        removedBy: adminId,
        notes: notes
      }
    };
    
  } catch (error) {
    console.error('Erreur lors du retrait de l\'assignation:', error);
    throw error;
  }
};

// 🏪 Fonctions d'approbation du vendeur
const getPendingSellerApprovals = async (sellerId) => {
  try {
    console.log(`🔍 Récupération des approbations en attente pour le vendeur ${sellerId}`);
    
    const pendingApprovals = await prisma.deliveryProductCollection.findMany({
      where: {
        shop: {
          seller_id: sellerId
        },
        status: 'pending',
        seller_approval_required: true,
        seller_approved_at: null
      },
      include: {
        delivery: {
          include: {
            delivery_person: {
              select: {
                id: true,
                full_name: true,
                phone_number: true,
                email: true
              }
            }
          }
        },
        product: {
          select: {
            id: true,
            name: true,
            price: true,
            image: true
          }
        },
        shop: {
          select: {
            id: true,
            name: true,
            address: true,
            phone: true
          }
        }
      },
      orderBy: {
        delivery: {
          assigned_at: 'asc'
        }
      }
    });

    console.log(`📦 ${pendingApprovals.length} produits en attente d'approbation trouvés`);
    
    return {
      success: true,
      pendingApprovals: pendingApprovals.map(approval => ({
        id: approval.id,
        deliveryId: approval.delivery_id,
        productId: approval.product_id,
        product: approval.product,
        shop: approval.shop,
        deliveryPerson: approval.delivery.delivery_person,
        status: approval.status,
        notes: approval.notes,
        createdAt: approval.delivery.assigned_at
      }))
    };
    
  } catch (error) {
    console.error('Erreur lors de la récupération des approbations en attente:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

const approveProductCollection = async (collectionId, sellerId, approved = true, rejectionReason = null) => {
  try {
    console.log(`🔍 Traitement de l'approbation ${approved ? 'positive' : 'négative'} pour la collection ${collectionId}`);
    
    // Vérifier que la collection appartient au vendeur
    const collection = await prisma.deliveryProductCollection.findFirst({
      where: {
        id: collectionId,
        shop: {
          seller_id: sellerId
        },
        status: 'pending'
      },
      include: {
        delivery: {
          include: {
            delivery_person: {
              select: {
                full_name: true,
                phone_number: true
              }
            }
          }
        },
        product: {
          select: {
            name: true
          }
        }
      }
    });

    if (!collection) {
      throw new Error('Collection non trouvée ou non autorisée');
    }

    const updateData = {
      seller_approved_at: new Date(),
      seller_approved_by: sellerId,
      seller_rejection_reason: approved ? null : rejectionReason
    };

    if (approved) {
      // Approuver la collection
      await prisma.deliveryProductCollection.update({
        where: { id: collectionId },
        data: updateData
      });

      // Vérifier si toutes les collections de cette livraison sont approuvées
      const totalCollections = await prisma.deliveryProductCollection.count({
        where: { delivery_id: collection.delivery_id }
      });

      const approvedCollections = await prisma.deliveryProductCollection.count({
        where: {
          delivery_id: collection.delivery_id,
          seller_approved_at: { not: null }
        }
      });

      // Si toutes les collections sont approuvées, changer le statut de la livraison
      if (approvedCollections === totalCollections) {
        await prisma.delivery.update({
          where: { id: collection.delivery_id },
          data: { status: 'en_attente' }
        });
      }

      console.log(`✅ Collection ${collectionId} approuvée par le vendeur`);
      
      return {
        success: true,
        message: `Collection du produit "${collection.product.name}" approuvée avec succès`,
        collection: {
          id: collection.id,
          productName: collection.product.name,
          approved: true,
          approvedAt: new Date().toISOString()
        }
      };
    } else {
      // Rejeter la collection
      await prisma.deliveryProductCollection.update({
        where: { id: collectionId },
        data: {
          ...updateData,
          status: 'rejected'
        }
      });

      // Changer le statut de la livraison en échec
      await prisma.delivery.update({
        where: { id: collection.delivery_id },
        data: { 
          status: 'chou_', // Prisma enum value for 'échoué'
          notes: `Collection rejetée par le vendeur: ${rejectionReason || 'Aucune raison fournie'}`
        }
      });

      console.log(`❌ Collection ${collectionId} rejetée par le vendeur`);
      
      return {
        success: true,
        message: `Collection du produit "${collection.product.name}" rejetée`,
        collection: {
          id: collection.id,
          productName: collection.product.name,
          approved: false,
          rejectionReason: rejectionReason,
          rejectedAt: new Date().toISOString()
        }
      };
    }
    
  } catch (error) {
    console.error('Erreur lors de l\'approbation de la collection:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

const getSellerDeliveryHistory = async (sellerId, limit = 50) => {
  try {
    console.log(`🔍 Récupération de l'historique des livraisons pour le vendeur ${sellerId}`);
    
    const history = await prisma.deliveryProductCollection.findMany({
      where: {
        shop: {
          seller_id: sellerId
        }
      },
      include: {
        delivery: {
          include: {
            delivery_person: {
              select: {
                full_name: true,
                phone_number: true
              }
            }
          }
        },
        product: {
          select: {
            name: true,
            price: true
          }
        }
      },
      orderBy: {
        seller_approved_at: 'desc'
      },
      take: limit
    });

    console.log(`📦 ${history.length} entrées d'historique trouvées`);
    
    return {
      success: true,
      history: history.map(entry => ({
        id: entry.id,
        productName: entry.product.name,
        productPrice: entry.product.price,
        deliveryPerson: entry.delivery.delivery_person,
        status: entry.status,
        approved: entry.seller_approved_at ? true : false,
        approvedAt: entry.seller_approved_at,
        rejectionReason: entry.seller_rejection_reason,
        collectedAt: entry.collected_at
      }))
    };
    
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'historique:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

module.exports = {
  createOrderWithDelivery,
  collectProduct,
  startGPSTracking,
  recordGPSPosition,
  validateDelivery,
  getDeliveryDetails,
  getDeliveriesForPerson,
  generateValidationCode,
  // Admin functions
  assignDeliveryToPerson,
  getAllDeliveries,
  getAvailableDeliveryPersonnel,
  createManualDelivery,
  createCompleteDelivery,
  getOrdersPendingDelivery,
  assignDeliveryToOrder,
  getDeliveryPersonnelWithWorkload,
  getDeliveryStats,
  unassignDeliveryFromOrder,
  // Seller approval functions
  getPendingSellerApprovals,
  approveProductCollection,
  getSellerDeliveryHistory
};