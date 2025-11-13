import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Button } from './ui/button';
import { Avatar, AvatarFallback } from './ui/avatar';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from './ui/dropdown-menu';
import { Package, Clock, CheckCircle, Truck, QrCode, LogOut, Settings, Search, Menu, X, Hash, AlertCircle, User } from 'lucide-react';
import { DeliveryQRScanner } from './DeliveryQRScanner';
import { useAuth } from './AuthContext';
import { useNavigate } from 'react-router-dom';
import { AdminOrder } from '../services/adminService';
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';
import { useDeliveryOrders } from '../hooks/useDeliveryOrders';
import { VirtualizedOrderList } from './VirtualizedOrderList';
import { DeliveryNotificationCenter } from './DeliveryNotificationCenter';
import { toast } from 'sonner';
// @ts-ignore - Hook WebSocket personnalisé
import useWebSocket from '../hooks/useWebSocket';

// Interface déplacée vers DeliveryOrderCard et useDeliveryOrders

interface DeliveryNotification {
  type: 'new_order' | 'collection_reminder' | 'delivery_ready' | 'urgent';
  title: string;
  message: string;
  orderNumber?: string;
  priority: 'low' | 'medium' | 'high';
  duration?: number;
  onClick?: () => void;
  clickable?: boolean;
}

interface DeliveryDashboardProps {
  onQRCodeScanned?: (code: string, orderData?: any) => void;
  adminOrders?: AdminOrder[];
  onOrderUpdate?: (orderId: string, updates: Partial<AdminOrder>) => void;
  notificationFunctions?: {
    addNotification: (notification: DeliveryNotification) => string;
    removeNotification: (id: string) => void;
  };
  isAdminMode?: boolean; // Nouveau prop pour indiquer le mode administrateur
}

const DeliveryInterface: React.FC<DeliveryDashboardProps> = ({ 
  onQRCodeScanned, 
  adminOrders,
  onOrderUpdate,
  notificationFunctions,
  isAdminMode = false
}) => {
  const { user, isAuthenticated, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationMethod, setVerificationMethod] = useState<'qr' | 'manual'>('qr');
  const [verificationError, setVerificationError] = useState("");
  const [showSettings, setShowSettings] = useState(false);
  const [processingOrderId, setProcessingOrderId] = useState<string | null>(null);
  const [page] = useState(1);
  const [pageSize] = useState(20);

  // Utiliser le hook optimisé pour charger les commandes
  const {
    orders,
    isLoading: ordersLoading,
    refetch: refetchOrders,
  } = useDeliveryOrders({
    isAdminMode,
    adminOrders,
    userId: user?.id,
    page,
    pageSize,
  });

  // Utiliser les fonctions de notification du parent ou créer les nôtres
  const localNotificationHook = useDeliveryNotifications();
  const {
    addNotification,
    notifications
  } = notificationFunctions ? {
    addNotification: notificationFunctions.addNotification,
    notifications: localNotificationHook.notifications // Toujours utiliser les notifications locales pour l'affichage
  } : localNotificationHook;

  // WebSocket pour les notifications en temps réel
  const { deliveryAssigned, approvalResponse, deliveryStatus, deliveryCompleted } = useWebSocket(user?.id, 'delivery');

  // Fonction pour gérer les clics sur les notifications
  const handleNotificationClick = (orderId?: string, tab?: string) => {
    console.log('🔔 Notification cliquée:', { orderId, tab, ordersCount: orders.length });
    
    if (orderId) {
      // Naviguer vers la commande spécifique
      const order = orders.find((o: any) => o.id.toString() === orderId);
      if (order) {
        console.log('📦 Commande trouvée:', order);
        
        // Basculer vers l'onglet approprié selon le statut de la commande
        if (['pending', 'confirmed', 'processing'].includes(order.status)) {
          setActiveTab('pending');
        } else if (order.status === 'shipped') {
          setActiveTab('transit');
        } else if (order.status === 'delivered') {
          setActiveTab('delivered');
        }
        
        // Scroll vers la commande avec mise en surbrillance
        setTimeout(() => {
          const orderElement = document.querySelector(`[data-order-id="${orderId}"]`);
          if (orderElement) {
            orderElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Mise en surbrillance temporaire
            orderElement.classList.add('ring-4', 'ring-orange-400', 'ring-opacity-75', 'animate-pulse');
            setTimeout(() => {
              orderElement.classList.remove('ring-4', 'ring-orange-400', 'ring-opacity-75', 'animate-pulse');
            }, 3000);
          } else {
            console.warn('❌ Élément de commande non trouvé:', orderId);
          }
        }, 100);
      } else {
        console.warn('❌ Commande non trouvée:', orderId);
        // Si la commande n'est pas trouvée, basculer vers l'onglet pending pour recharger
        setActiveTab('pending');
      }
    } else if (tab) {
      console.log('📱 Basculement vers l\'onglet:', tab);
      setActiveTab(tab);
    } else {
      console.log('📋 Pas d\'action spécifique, basculement vers pending');
      setActiveTab('pending');
    }
  };

  // Notification de bienvenue au chargement initial (une seule fois)
  useEffect(() => {
    // N'afficher la notification que si on vient de charger les données (transition de loading à loaded)
    if (!ordersLoading && orders.length >= 0 && user?.full_name) {
      const timer = setTimeout(() => {
        addNotification({
          type: 'new_order',
          title: '👋 Bienvenue dans votre interface de livraison',
          message: `Bonjour ${user.full_name} ! Votre interface est prête. Les nouvelles commandes apparaîtront ici.`,
          priority: 'medium',
          duration: 15000, // 15 secondes pour la bienvenue
          clickable: false
        });
      }, 1000);
      
      // Cleanup pour éviter les doublons si le composant se remonte
      return () => clearTimeout(timer);
    }
  }, [ordersLoading, user?.full_name, addNotification]); // Dépendances complètes

  // Ref pour suivre les livraisons déjà notifiées et éviter les doublons
  const notifiedDeliveryIdsRef = useRef(new Set<string>());
  const notifiedApprovalIdsRef = useRef(new Set<string>());
  const notifiedStatusIdsRef = useRef(new Set<string>());
  const notifiedCompletedIdsRef = useRef(new Set<string>());

  // Gérer les notifications d'assignation de livraison
  useEffect(() => {
    if (deliveryAssigned && deliveryAssigned.deliveryId) {
      const deliveryId = deliveryAssigned.deliveryId.toString();
      
      // Vérifier si cette livraison a déjà été notifiée
      if (notifiedDeliveryIdsRef.current.has(deliveryId)) {
        console.log('⚠️ Livraison déjà notifiée, ignoration:', deliveryId);
        return;
      }
      
      console.log('🔔 Nouvelle livraison assignée:', deliveryAssigned);
      
      // Marquer comme notifiée immédiatement
      notifiedDeliveryIdsRef.current.add(deliveryId);
      
      // Actualiser la liste des commandes
      refetchOrders();
      
      // Notification principale avec toutes les informations
      addNotification({
        type: 'new_order',
        title: '🎯 Nouvelle livraison assignée',
        message: `Commande ${deliveryAssigned.orderNumber || `ORDER-${deliveryAssigned.orderId}`} de ${deliveryAssigned.buyerName || 'Client'} - Montant: ${deliveryAssigned.total ? deliveryAssigned.total.toLocaleString('fr-FR') : 'N/A'} FCFA`,
        orderNumber: deliveryAssigned.orderNumber || `ORDER-${deliveryAssigned.orderId}`,
        priority: 'high',
        duration: 30000, // 30 secondes pour laisser le temps de lire
        clickable: true,
        onClick: () => handleNotificationClick(deliveryAssigned.orderId?.toString(), 'pending')
      });
      
      // Notification de détails supplémentaires
      addNotification({
        type: 'new_order',
        title: '📍 Détails de la livraison',
        message: `Boutique: ${deliveryAssigned.shopName || 'N/A'} | Adresse: ${deliveryAssigned.shippingAddress || 'Non renseignée'}`,
        orderNumber: deliveryAssigned.orderNumber || `ORDER-${deliveryAssigned.orderId}`,
        priority: 'medium',
        duration: 25000, // 25 secondes pour les détails
        clickable: true,
        onClick: () => handleNotificationClick(deliveryAssigned.orderId?.toString(), 'pending')
      });
      
      // Notification avec code de validation
      if (deliveryAssigned.validationCode) {
        addNotification({
          type: 'new_order',
          title: '🔐 Code de validation',
          message: `Code pour la livraison: ${deliveryAssigned.validationCode}`,
          orderNumber: deliveryAssigned.orderNumber || `ORDER-${deliveryAssigned.orderId}`,
          priority: 'high',
          duration: 0, // Ne pas auto-supprimer - important à retenir
          clickable: true,
          onClick: () => handleNotificationClick(deliveryAssigned.orderId?.toString(), 'pending')
        });
      }
    }
  }, [deliveryAssigned, addNotification, handleNotificationClick]);

  // Gérer les réponses d'approbation du vendeur
  useEffect(() => {
    if (approvalResponse && approvalResponse.orderId) {
      const approvalKey = `${approvalResponse.orderId}-${approvalResponse.shopName}`;
      
      // Vérifier si cette approbation a déjà été notifiée
      if (notifiedApprovalIdsRef.current.has(approvalKey)) {
        console.log('⚠️ Approbation déjà notifiée, ignoration:', approvalKey);
        return;
      }
      
      console.log('📨 Réponse d\'approbation reçue:', approvalResponse);
      
      // Marquer comme notifiée immédiatement
      notifiedApprovalIdsRef.current.add(approvalKey);
      
      // Recharger les commandes pour mettre à jour les statuts
      refetchOrders();
      
      if (approvalResponse.approved) {
        // Notification de succès
        addNotification({
          type: 'new_order',
          title: '✅ Approbation reçue',
          message: `Le vendeur de la boutique "${approvalResponse.shopName}" a approuvé la récupération des produits pour la commande #${approvalResponse.orderId}. Vous pouvez maintenant récupérer les produits !`,
          orderNumber: `ORDER-${approvalResponse.orderId}`,
          priority: 'high',
          duration: 15000,
          clickable: true,
          onClick: () => handleNotificationClick(approvalResponse.orderId?.toString(), 'pending')
        });
      } else {
        // Notification de refus
        addNotification({
          type: 'urgent',
          title: '❌ Récupération refusée',
          message: `Le vendeur de la boutique "${approvalResponse.shopName}" a refusé la récupération des produits pour la commande #${approvalResponse.orderId}. Raison: ${approvalResponse.reason || 'Non spécifiée'}`,
          orderNumber: `ORDER-${approvalResponse.orderId}`,
          priority: 'high',
          duration: 20000,
          clickable: true,
          onClick: () => handleNotificationClick(approvalResponse.orderId?.toString(), 'pending')
        });
      }
    }
  }, [approvalResponse, addNotification, handleNotificationClick, refetchOrders]);

  // 🔥 NOUVEAU: Gérer les mises à jour de statut de livraison en temps réel via WebSocket
  useEffect(() => {
    if (deliveryStatus && deliveryStatus.orderId && deliveryStatus.status) {
      const statusKey = `${deliveryStatus.orderId}-${deliveryStatus.status}`;
      
      // Vérifier si ce statut a déjà été notifié
      if (notifiedStatusIdsRef.current.has(statusKey)) {
        console.log('⚠️ Statut déjà notifié, ignoration:', statusKey);
        return;
      }
      
      console.log('🔄 Mise à jour du statut de livraison reçue via WebSocket:', deliveryStatus);
      
      // Marquer comme notifié immédiatement
      notifiedStatusIdsRef.current.add(statusKey);
      
      // Rafraîchir immédiatement les données pour refléter le nouveau statut
      refetchOrders();
      
      // Notifier l'utilisateur du changement de statut
      const statusMessages: { [key: string]: { title: string; message: string; type: string } } = {
        'en_attente_approbation_vendeur': {
          title: '⏳ En attente d\'approbation',
          message: 'Demande d\'approbation envoyée au vendeur',
          type: 'new_order'
        },
        'collecte_en_cours': {
          title: '✅ Récupération confirmée',
          message: 'Les produits ont été récupérés, direction le client !',
          type: 'delivery_ready'
        },
        'en_route': {
          title: '🚚 En route',
          message: 'Livraison en cours vers le client',
          type: 'new_order'
        },
        'livré': {
          title: '🎉 Livraison confirmée',
          message: 'La livraison a été confirmée avec succès',
          type: 'delivery_ready'
        }
      };

      const statusInfo = statusMessages[deliveryStatus.status];
      if (statusInfo) {
        addNotification({
          type: statusInfo.type as any,
          title: statusInfo.title,
          message: `${statusInfo.message} - Commande #${deliveryStatus.orderId || deliveryStatus.deliveryId}`,
          priority: 'medium',
          duration: 8000,
          clickable: true,
          onClick: () => {
            const targetTab = deliveryStatus.status === 'livré' ? 'delivered' : 
                             deliveryStatus.status === 'collecte_en_cours' || deliveryStatus.status === 'en_route' ? 'transit' : 
                             'pending';
            handleNotificationClick(deliveryStatus.orderId?.toString(), targetTab);
          }
        });
      }
    }
  }, [deliveryStatus, refetchOrders, addNotification, handleNotificationClick]);

  // 🔥 NOUVEAU: Gérer les notifications de livraison complétée
  useEffect(() => {
    if (deliveryCompleted) {
      const completedKey = `delivery-completed-${Date.now()}`;
      
      // Vérifier si cette complétion a déjà été notifiée (dans les 5 dernières secondes)
      const recentKeys = Array.from(notifiedCompletedIdsRef.current).filter(key => {
        const timestamp = parseInt(key.split('-').pop() || '0');
        return Date.now() - timestamp < 5000; // 5 secondes
      });
      
      if (recentKeys.length > 0) {
        console.log('⚠️ Complétion déjà notifiée récemment, ignoration');
        return;
      }
      
      console.log('🎉 Livraison complétée reçue via WebSocket:', deliveryCompleted);
      
      // Marquer comme notifiée
      notifiedCompletedIdsRef.current.add(completedKey);
      
      // Nettoyer les anciennes clés (garder seulement les 10 dernières)
      if (notifiedCompletedIdsRef.current.size > 10) {
        const keysArray = Array.from(notifiedCompletedIdsRef.current);
        keysArray.slice(0, -10).forEach(key => notifiedCompletedIdsRef.current.delete(key));
      }
      
      // Rafraîchir immédiatement les données
      refetchOrders();
      
      addNotification({
        type: 'delivery_ready',
        title: '🎉 Livraison terminée avec succès',
        message: 'La livraison a été validée et complétée. Excellent travail !',
        priority: 'high',
        duration: 10000,
        clickable: true,
        onClick: () => handleNotificationClick(undefined, 'delivered')
      });
    }
  }, [deliveryCompleted, refetchOrders, addNotification, handleNotificationClick]);

  // Fonction pour demander l'approbation du vendeur (global - pour toute la commande)
  const requestSellerApproval = async (deliveryId: number, orderId: string) => {
    try {
      console.log('📤 Envoi de demande d\'approbation au vendeur...');
      
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      const response = await fetch(`http://localhost:4000/api/delivery/${deliveryId}/request-approval`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          orderId: orderId,
          deliveryId: deliveryId,
          requestType: 'pickup_approval'
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Demande d\'approbation envoyée:', result);
        
        // Notifier le livreur que la demande a été envoyée
        addNotification({
          type: 'new_order',
          title: '📤 Demande envoyée',
          message: `Demande d'approbation envoyée au vendeur. En attente de réponse...`,
          duration: 10000,
          priority: 'medium'
        });
      } else {
        console.error('❌ Erreur lors de l\'envoi de la demande');
        addNotification({
          type: 'urgent',
          title: '❌ Erreur d\'envoi',
          message: 'Impossible d\'envoyer la demande d\'approbation au vendeur.',
          duration: 5000,
          priority: 'high'
        });
      }
    } catch (error) {
      console.error('💥 Erreur lors de la demande d\'approbation:', error);
      addNotification({
        type: 'urgent',
        title: '❌ Erreur',
        message: 'Erreur lors de l\'envoi de la demande d\'approbation.',
        duration: 5000,
        priority: 'high'
      });
    }
  };

  // Fonction pour demander l'approbation par boutique spécifique
  const handleRequestShopApproval = useCallback(async (shopId: number, deliveryId: number, orderId: string) => {
    try {
      console.log(`📤 Envoi de demande d'approbation pour la boutique ${shopId}...`);
      
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      const response = await fetch(`http://localhost:4000/api/delivery/${deliveryId}/request-shop-approval`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          orderId: orderId,
          deliveryId: deliveryId,
          shopId: shopId,
          requestType: 'shop_pickup_approval'
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('✅ Demande d\'approbation envoyée pour la boutique:', result);
        
        // Notifier le livreur
        addNotification({
          type: 'new_order',
          title: '📤 Demande envoyée à la boutique',
          message: `Demande d'approbation envoyée au vendeur de la boutique ${result.data?.shopName || ''}. En attente de réponse...`,
          duration: 10000,
          priority: 'medium',
          clickable: true,
          onClick: () => handleNotificationClick(orderId, 'pending')
        });

        // Recharger les commandes pour mettre à jour les statuts
        await refetchOrders();
      } else {
        const errorData = await response.json();
        console.error('❌ Erreur lors de l\'envoi de la demande:', errorData);
        addNotification({
          type: 'urgent',
          title: '❌ Erreur d\'envoi',
          message: errorData.message || 'Impossible d\'envoyer la demande d\'approbation au vendeur.',
          duration: 5000,
          priority: 'high'
        });
      }
    } catch (error) {
      console.error('💥 Erreur lors de la demande d\'approbation boutique:', error);
      addNotification({
        type: 'urgent',
        title: '❌ Erreur',
        message: 'Erreur lors de l\'envoi de la demande d\'approbation.',
        duration: 5000,
        priority: 'high'
      });
    }
  }, [addNotification, refetchOrders, handleNotificationClick]);

  const handleOrderPickup = useCallback(async (orderId: string) => {
    try {
      // Activer l'état de chargement
      setProcessingOrderId(orderId);
      
      // Trouver la livraison correspondante à cette commande
      const order = orders.find((o: any) => o.id.toString() === orderId);
      if (!order) {
        console.error('Commande non trouvée');
        setProcessingOrderId(null);
        return;
      }

      // Vérifier que l'ordre a une propriété delivery (type guard)
      const delivery = 'delivery' in order ? order.delivery : null;
      if (!delivery) {
        console.error('Livraison non trouvée pour cette commande');
        setProcessingOrderId(null);
        return;
      }

      const deliveryId = delivery.id;
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      
      // Vérifier que la livraison n'est pas déjà en attente d'approbation du vendeur
      console.log('🔍 Statut de livraison:', delivery.status);
      if (delivery.status === 'en_attente_approbation_vendeur') {
        console.log('🚫 Livraison déjà en attente d\'approbation - blocage');
        addNotification({
          type: 'urgent',
          title: '❌ Déjà en attente',
          message: 'Cette commande est déjà en attente d\'approbation du vendeur.',
          duration: 5000,
          priority: 'high'
        });
        setProcessingOrderId(null);
        return;
      }
      
      console.log('✅ Prêt à envoyer la demande d\'approbation');
      
      // Mettre à jour le statut de la livraison côté serveur AVANT d'envoyer la demande
      console.log('📤 Tentative de mise à jour du statut:', {
        deliveryId,
        status: 'en_attente_approbation_vendeur',
        endpoint: 'http://localhost:4000/api/delivery/status'
      });
      
      const updateStatusResponse = await fetch('http://localhost:4000/api/delivery/status', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deliveryId: deliveryId,
          status: 'en_attente_approbation_vendeur'
        })
      });

      console.log('📡 Réponse de mise à jour du statut:', updateStatusResponse.status, updateStatusResponse.statusText);

      if (!updateStatusResponse.ok) {
        const errorText = await updateStatusResponse.text();
        console.error('❌ Erreur lors de la mise à jour du statut');
        console.error('📄 Détails de l\'erreur:', errorText);
        console.error('🔍 Status code:', updateStatusResponse.status);
        
        addNotification({
          type: 'urgent',
          title: '❌ Erreur de mise à jour',
          message: `Impossible de mettre à jour le statut de la livraison. Code: ${updateStatusResponse.status}`,
          duration: 5000,
          priority: 'high'
        });
        setProcessingOrderId(null);
        return;
      }

      const updateResult = await updateStatusResponse.json();
      console.log('✅ Résultat de la mise à jour:', updateResult);

      console.log('✅ Statut mis à jour côté serveur: en_attente_approbation_vendeur');
      
      // Toast immédiat pour informer l'utilisateur
      toast.success('Demande envoyée !', {
        description: 'La demande d\'approbation a été envoyée au vendeur. Veuillez patienter...'
      });
      
      // Envoyer une demande d'approbation au vendeur
      await requestSellerApproval(deliveryId, orderId);

      // Recharger les commandes depuis l'API pour obtenir les données à jour
      await refetchOrders();

      // Toast de confirmation après rechargement
      toast.info('En attente d\'approbation', {
        description: 'Le vendeur doit approuver la récupération avant que vous puissiez procéder.',
        duration: 5000
      });

      // Informer le livreur qu'il faut attendre l'approbation
      addNotification({
        type: 'new_order',
        title: "🕒 En attente d'approbation du vendeur",
        message: `Demande envoyée au vendeur pour la commande ${orderId}. Vous serez notifié dès approbation.`,
        orderNumber: `ORDER-${orderId}`,
        priority: 'medium',
        duration: 12000,
        clickable: true,
        onClick: () => handleNotificationClick(orderId, 'pending')
      });

      // Désactiver l'état de chargement
      setProcessingOrderId(null);

      return; // Ne pas forcer la mise à jour du statut ici, attendre l'approbation
    } catch (error) {
      console.error('Erreur lors de la récupération de la commande:', error);
      
      // Notification d'erreur cliquable
      addNotification({
        type: 'urgent',
        title: '⚠️ Erreur de connexion',
        message: `Problème de connexion lors de la récupération de la commande ${orderId}. Vérifiez votre connexion internet.`,
        orderNumber: `ORDER-${orderId}`,
        priority: 'high',
        duration: 10000,
        clickable: true,
        onClick: () => handleNotificationClick(orderId, 'pending')
      });
      
      // Désactiver l'état de chargement en cas d'erreur
      setProcessingOrderId(null);
    }
  }, [orders, addNotification, refetchOrders]);

  // Nouvelle fonction pour confirmer la récupération après approbation du vendeur
  const handleConfirmPickup = useCallback(async (orderId: string) => {
    try {
      console.log('📦 Confirmation de récupération pour la commande:', orderId);
      
      // Activer l'état de chargement
      setProcessingOrderId(orderId);
      
      // Trouver la commande correspondante
      const order = orders.find((o: any) => o.id.toString() === orderId);
      if (!order) {
        console.error('❌ Commande non trouvée');
        toast.error('Erreur', { description: 'Commande non trouvée' });
        setProcessingOrderId(null);
        return;
      }

      // Vérifier que l'ordre a une propriété delivery (type guard)
      const delivery = 'delivery' in order ? order.delivery : null;
      if (!delivery) {
        console.error('❌ Livraison non trouvée pour cette commande');
        toast.error('Erreur', { description: 'Livraison non trouvée' });
        setProcessingOrderId(null);
        return;
      }

      const deliveryId = delivery.id;
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      
      console.log('🚚 Mise à jour du statut vers collecte_en_cours...');
      
      // Mettre à jour le statut de la livraison vers "collecte_en_cours" (colis récupéré, en route vers l'acheteur)
      const response = await fetch('http://localhost:4000/api/delivery/status', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          deliveryId: deliveryId,
          status: 'collecte_en_cours'
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('❌ Erreur lors de la confirmation:', errorData);
        throw new Error(errorData.message || 'Erreur lors de la confirmation');
      }

      const result = await response.json();
      console.log('✅ Résultat de la confirmation:', result);
      
      // Toast de succès
      toast.success('Récupération confirmée ! 🎉', {
        description: 'Les produits sont maintenant en route vers le client.'
      });
      
      // Recharger les commandes pour mettre à jour l'affichage
      await refetchOrders();
      
      // Notification de succès détaillée
      addNotification({
        type: 'delivery_ready',
        title: '✅ Colis récupéré avec succès',
        message: `Vous avez confirmé la récupération des produits pour la commande ${orderId}. Direction: ${order.shipping_address}`,
        orderNumber: `ORDER-${orderId}`,
        priority: 'high',
        duration: 10000,
        clickable: true,
        onClick: () => handleNotificationClick(orderId, 'transit')
      });
      
      // Notification de rappel pour la livraison
      setTimeout(() => {
        addNotification({
          type: 'new_order',
          title: '🚚 En route vers le client',
          message: `N'oubliez pas de scanner le QR code ou d'obtenir le code de validation pour confirmer la livraison.`,
          orderNumber: `ORDER-${orderId}`,
          priority: 'medium',
          duration: 8000,
          clickable: true,
          onClick: () => handleNotificationClick(orderId, 'transit')
        });
      }, 2000);
      
      // Désactiver l'état de chargement
      setProcessingOrderId(null);
      
    } catch (error) {
      console.error('💥 Erreur lors de la confirmation de récupération:', error);
      
      toast.error('Erreur', {
        description: 'Impossible de confirmer la récupération'
      });
      
      addNotification({
        type: 'urgent',
        title: '❌ Erreur de confirmation',
        message: `Impossible de confirmer la récupération de la commande ${orderId}. Veuillez réessayer.`,
        orderNumber: `ORDER-${orderId}`,
        priority: 'high',
        duration: 8000,
        clickable: true,
        onClick: () => handleNotificationClick(orderId, 'pending')
      });
      
      setProcessingOrderId(null);
    }
  }, [orders, addNotification, refetchOrders, handleNotificationClick]);

  const handleDelivery = useCallback((orderId: string) => {
    setCurrentOrderId(orderId);
    setShowVerificationModal(true);
    setVerificationError("");
    setVerificationCode("");
  }, []);

  const handleVerificationSubmit = async () => {
    if (!verificationCode.trim()) {
      setVerificationError("Veuillez saisir ou scanner un code de vérification");
      return;
    }

    try {
      // Valider le code via l'API avant de procéder à la livraison
      let qrCodeData = verificationCode.trim();
      
      // Essayer de parser le code comme JSON (code QR complet du CashPaymentModal)
      try {
        const parsedCode = JSON.parse(verificationCode.trim());
        if (parsedCode.orderId && parsedCode.deliveryCode) {
          qrCodeData = verificationCode.trim(); // C'est un code QR complet
        } else {
          throw new Error('Not a complete QR code');
        }
      } catch {
        // C'est probablement un code de validation simple (6 caractères)
        qrCodeData = verificationCode.trim();
      }

      // Valider le code avec l'API
      const validationResponse = await fetch('http://localhost:4000/api/payments/validate-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        },
        body: JSON.stringify({ qrCodeData })
      });

      const validationResult = await validationResponse.json();

      if (!validationResponse.ok || !validationResult.success) {
        setVerificationError(validationResult.message || 'Code invalide ou commande non trouvée');
        // Ne pas afficher de toast ici, l'erreur est déjà affichée dans le modal
        return;
      }

      // Si la validation réussit, procéder à la livraison
      const orderId = validationResult.order.id;
      
      // Trouver la livraison correspondante à cette commande
      const order = orders.find((o: any) => o.id.toString() === orderId.toString());
      if (!order) {
        setVerificationError("Commande non trouvée");
        return;
      }

      // Vérifier que l'ordre a une propriété delivery (type guard)
      const delivery = 'delivery' in order ? order.delivery : null;
      if (!delivery) {
        setVerificationError("Livraison non trouvée pour cette commande");
        return;
      }

      const deliveryId = delivery.id;
      
      // Mettre à jour le statut de la livraison vers "livré"
      const response = await fetch('http://localhost:4000/api/delivery/status', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        },
        body: JSON.stringify({
          deliveryId: deliveryId,
          status: 'livré',
          validationCode: verificationCode
        })
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Statut de livraison mis à jour:', result);
        
        // Rafraîchir les données
        await refetchOrders();
        
        if (onOrderUpdate && currentOrderId) {
          onOrderUpdate(currentOrderId, { status: 'delivered' });
        }

        setShowVerificationModal(false);
        setCurrentOrderId(null);
        setVerificationCode("");
        setVerificationError("");
        
        // Notification de succès de livraison cliquable
        const order = orders.find((o: any) => o.id.toString() === currentOrderId);
        addNotification({
          type: 'delivery_ready',
          title: '🎉 Livraison confirmée avec succès',
          message: `Commande ${currentOrderId} livrée avec succès chez ${order?.buyer_name || 'le client'}. Montant: ${order?.total ? order.total.toLocaleString('fr-FR') : 'N/A'} FCFA`,
          orderNumber: `ORDER-${currentOrderId}`,
          priority: 'high',
          duration: 12000,
          clickable: true,
          onClick: () => {
            if (currentOrderId) {
              handleNotificationClick(currentOrderId, 'delivered');
            }
          }
        });
        
        // Notification de félicitations
        setTimeout(() => {
          addNotification({
            type: 'delivery_ready',
            title: '👏 Excellente livraison !',
            message: `Merci pour cette livraison réussie. ${order?.buyer_name || 'Le client'} a reçu sa commande.`,
            orderNumber: `ORDER-${currentOrderId}`,
            priority: 'medium',
            duration: 10000,
            clickable: true,
            onClick: () => {
              if (currentOrderId) {
                handleNotificationClick(currentOrderId, 'delivered');
              }
            }
          });
        }, 2000);
        
        console.log('Livraison confirmée avec succès !');
      } else {
        const errorData = await response.json();
        setVerificationError(errorData.message || "Erreur lors de la confirmation de livraison");
        
        // Notification d'erreur cliquable
        addNotification({
          type: 'urgent',
          title: '❌ Erreur de livraison',
          message: `Impossible de confirmer la livraison: ${errorData.message || "Erreur inconnue"}. Vérifiez le code de validation.`,
          orderNumber: currentOrderId ? `ORDER-${currentOrderId}` : undefined,
          priority: 'high',
          duration: 10000,
          clickable: true,
          onClick: () => currentOrderId && handleNotificationClick(currentOrderId, 'transit')
        });
      }
    } catch (error) {
      console.error('Erreur lors de la confirmation de livraison:', error);
      setVerificationError("Erreur lors de la confirmation de livraison");
      
      // Notification d'erreur cliquable
      addNotification({
        type: 'urgent',
        title: '⚠️ Erreur de connexion',
        message: `Problème de connexion lors de la confirmation de livraison de la commande ${currentOrderId}. Vérifiez votre connexion.`,
        orderNumber: currentOrderId ? `ORDER-${currentOrderId}` : undefined,
        priority: 'high',
        duration: 10000,
        clickable: true,
        onClick: () => currentOrderId && handleNotificationClick(currentOrderId, 'transit')
      });
    }
  };

  const handleQRCodeScannedForDelivery = async (code: string) => {
    console.log('Code scanné pour livraison:', code);
    
    // Valider le code via l'API (support QR code complet et code de validation simple)
    try {
      let qrCodeData = code;
      
      // Essayer de parser le code comme JSON (code QR complet du CashPaymentModal)
      try {
        const parsedCode = JSON.parse(code);
        if (parsedCode.orderId && parsedCode.deliveryCode) {
          qrCodeData = code; // C'est un code QR complet
        } else {
          throw new Error('Not a complete QR code');
        }
      } catch {
        // C'est probablement un code de validation simple (6 caractères)
        qrCodeData = code;
      }

      const response = await fetch('http://localhost:4000/api/payments/validate-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        },
        body: JSON.stringify({ qrCodeData })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setVerificationCode(code);
        setVerificationError("");
        toast.success('Code validé avec succès !', {
          description: `Commande ${result.order.orderNumber} prête pour livraison`
        });
      } else {
        setVerificationError(result.message || 'Code invalide ou commande non trouvée');
        // Ne pas afficher de toast ici, l'erreur est déjà affichée visuellement
      }
    } catch (error) {
      console.error('Erreur lors de la validation:', error);
      setVerificationError('Erreur lors de la validation du code');
      toast.error('Erreur lors de la validation');
    }
  };

  const closeVerificationModal = () => {
    setShowVerificationModal(false);
    setCurrentOrderId(null);
    setVerificationCode("");
    setVerificationError("");
  };

  const handleQRCodeScanned = async (code: string, orderData?: any) => {
    console.log('QR Code scanné:', code, orderData);
    
    // Si orderData est fourni, c'est que la livraison a été confirmée
    // On doit recharger les commandes et basculer vers l'onglet "Livrés"
    if (orderData) {
      console.log('✅ Livraison confirmée, rechargement des commandes...');
      
      // Recharger les commandes
      await refetchOrders();
      
      // Basculer vers l'onglet "Livrés"
      setActiveTab('delivered');
      
      // Notification de succès
      toast.success('Livraison confirmée', {
        description: `La commande ${orderData.orderNumber} est maintenant dans "Livrés"`
      });
      
      return;
    }
    
    try {
      // Valider le code QR via l'API
      const response = await fetch('http://localhost:4000/api/payments/validate-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        },
        body: JSON.stringify({ qrCodeData: code })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // Notification de succès cliquable
        if (notificationFunctions?.addNotification) {
          notificationFunctions.addNotification({
            type: 'delivery_ready',
            title: 'Code QR validé',
            message: `Commande ${result.order.orderNumber} validée avec succès`,
            priority: 'high',
            duration: 5000,
            clickable: true,
            onClick: () => handleNotificationClick(result.order.id.toString(), 'pending')
          });
        }
        
        // Appeler la fonction de callback si fournie
        if (onQRCodeScanned) {
          onQRCodeScanned(code, result.order);
        }
      } else {
        // Notification d'erreur cliquable
        if (notificationFunctions?.addNotification) {
          notificationFunctions.addNotification({
            type: 'urgent',
            title: 'Code QR invalide',
            message: result.message || 'Le code QR ne correspond à aucune commande assignée',
            priority: 'high',
            duration: 5000,
            clickable: true,
            onClick: () => handleNotificationClick(undefined, 'scanner')
          });
        }
      }
    } catch (error) {
      console.error('Erreur lors de la validation du code QR:', error);
      if (notificationFunctions?.addNotification) {
        notificationFunctions.addNotification({
          type: 'urgent',
          title: 'Erreur de validation',
          message: 'Impossible de valider le code QR',
          priority: 'high',
          duration: 5000,
          clickable: true,
          onClick: () => handleNotificationClick(undefined, 'scanner')
        });
      }
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
    }
  };

  const handleTabChange = (value: string) => {
    setActiveTab(value);
  };

  // Filtrage des commandes avec recherche (optimisé avec useMemo)
  const filteredOrders = useMemo(() => {
    return orders.filter((order: any) => {
      const matchesSearch = searchQuery === "" || 
        order.id.toString().toLowerCase().includes(searchQuery.toLowerCase()) ||
        order.buyer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (order.shipping_address || '').toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [orders, searchQuery]);

  // Filtrer par statut de livraison (optimisé avec useMemo)
  const pendingOrders = useMemo(() => {
    return filteredOrders.filter((o: any) => {
      const deliveryStatus = o.delivery?.status;
      // Afficher dans "Colis à récupérer" si pending, en_attente ou en_attente_approbation_vendeur
      // Les commandes avec approbation complète restent ici jusqu'à confirmation de récupération
      return deliveryStatus === 'pending' || deliveryStatus === 'en_attente' || deliveryStatus === 'en_attente_approbation_vendeur';
    });
  }, [filteredOrders]);
  
  const inTransitOrders = useMemo(() => {
    return filteredOrders.filter((o: any) => {
      const deliveryStatus = o.delivery?.status;
      // Afficher dans "En cours de livraison" si collecte_en_cours (colis récupéré), en_route ou shipped
      return deliveryStatus === 'collecte_en_cours' || deliveryStatus === 'en_route' || o.status === 'shipped';
    });
  }, [filteredOrders]);
  
  const deliveredOrders = useMemo(() => {
    return filteredOrders.filter((o: any) => {
      const deliveryStatus = o.delivery?.status;
      // Afficher dans "Livraisons terminées" si livré
      return deliveryStatus === 'livré' || o.status === 'delivered';
    });
  }, [filteredOrders]);

  // Loading state
  if (loading || ordersLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement des commandes...</p>
        </div>
      </div>
    );
  }

  // Auth check - Allow access for delivery users and administrators
  if (!isAuthenticated || (user?.role !== "delivery" && user?.role !== "superadmin")) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Accès restreint
          </h2>
          <p className="text-gray-600">Accès réservé aux livreurs et administrateurs</p>
        </div>
      </div>
    );
  }

  const statsCards = [
    {
      title: 'À récupérer',
      count: pendingOrders.length,
      description: 'Colis en attente',
      icon: Clock,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50'
    },
    {
      title: 'En livraison',
      count: inTransitOrders.length,
      description: 'En cours',
      icon: Package,
      color: 'text-blue-600',
      bgColor: 'bg-somba-blue'
    },
    {
      title: 'Livrés',
      count: deliveredOrders.length,
      description: 'Aujourd\'hui',
      icon: CheckCircle,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50'
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Les notifications sont maintenant gérées par le DeliveryManager parent */}
      {/* Header Amazon-style */}
      <header className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo et navigation */}
            <div className="flex items-center space-x-8">
              <div className="flex items-center space-x-3">
                <img 
                  src="/src/img/Logo.png" 
                  alt="SOMBA Logo" 
                  className="h-10 w-auto"
                />
                <span className="text-xs font-bold text-orange-600 bg-orange-100 px-2 py-1 rounded">
                  LIVREUR
                </span>
              </div>
              
              {/* Navigation principale */}
              <nav className="hidden md:flex space-x-6">
                <button 
                  onClick={() => handleTabChange("pending")}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "pending" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  À récupérer ({pendingOrders.length})
                </button>
                <button 
                  onClick={() => handleTabChange("transit")}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "transit" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  En livraison ({inTransitOrders.length})
                </button>
                <button 
                  onClick={() => handleTabChange("delivered")}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "delivered" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  Livrés ({deliveredOrders.length})
                </button>
                <button 
                  onClick={() => handleTabChange("scanner")}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === "scanner" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  Scanner QR
                </button>
              </nav>
            </div>

            {/* Barre de recherche */}
            <div className="flex-1 max-w-lg mx-8 hidden sm:block">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Rechercher une commande..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-orange-500 focus:border-orange-500 sm:text-sm"
                />
              </div>
            </div>

            {/* Actions utilisateur */}
            <div className="flex items-center space-x-4">
              {/* Menu utilisateur */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center space-x-2 p-2 rounded-md hover:bg-gray-100">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-orange-100 text-orange-700 font-semibold text-sm">
                        {user?.full_name?.charAt(0) || "L"}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:block text-sm font-medium text-gray-700">
                      {user?.full_name || "Livreur"}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end">
                  <DropdownMenuLabel>
                    Connecté en tant que <br />
                    <span className="font-semibold">{user?.full_name || "Livreur"}</span>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setShowSettings(true)} className="cursor-pointer">
                    <Settings className="mr-2 h-4 w-4" />
                    Paramètres
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    Déconnexion
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Menu mobile */}
              <button 
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="md:hidden p-2 text-gray-400 hover:text-gray-500"
              >
                <Menu className="h-6 w-6" />
              </button>
            </div>
          </div>

          {/* Menu mobile */}
          {showMobileMenu && (
            <div className="md:hidden border-t border-gray-200 py-4">
              <div className="space-y-2">
                <button 
                  onClick={() => {handleTabChange("pending"); setShowMobileMenu(false);}}
                  className={`block w-full text-left px-3 py-2 rounded-md text-sm font-medium ${
                    activeTab === "pending" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  À récupérer ({pendingOrders.length})
                </button>
                <button 
                  onClick={() => {handleTabChange("transit"); setShowMobileMenu(false);}}
                  className={`block w-full text-left px-3 py-2 rounded-md text-sm font-medium ${
                    activeTab === "transit" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  En livraison ({inTransitOrders.length})
                </button>
                <button 
                  onClick={() => {handleTabChange("delivered"); setShowMobileMenu(false);}}
                  className={`block w-full text-left px-3 py-2 rounded-md text-sm font-medium ${
                    activeTab === "delivered" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  Livrés ({deliveredOrders.length})
                </button>
                <button 
                  onClick={() => {handleTabChange("scanner"); setShowMobileMenu(false);}}
                  className={`block w-full text-left px-3 py-2 rounded-md text-sm font-medium ${
                    activeTab === "scanner" 
                      ? "bg-orange-100 text-orange-700" 
                      : "text-gray-700 hover:text-orange-600"
                  }`}
                >
                  Scanner QR
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Contenu principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Cartes de statistiques inspirées du DashboardPage */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {statsCards.map((stat, index) => {
            const Icon = stat.icon;
            const cardColors = [
              { bg: 'from-orange-500/20 to-orange-500/10', icon: 'from-orange-500/20 to-orange-500/10', text: 'text-orange-600', border: 'border-orange-200', accent: 'from-orange-500 to-orange-500/50' },
              { bg: 'from-blue-500/20 to-blue-500/10', icon: 'from-blue-500/20 to-blue-500/10', text: 'text-blue-600', border: 'border-blue-200', accent: 'from-blue-500 to-blue-500/50' },
              { bg: 'from-green-500/20 to-green-500/10', icon: 'from-green-500/20 to-green-500/10', text: 'text-green-600', border: 'border-green-200', accent: 'from-green-500 to-green-500/50' }
            ];
            const colors = cardColors[index];
            
            return (
              <div 
                key={index} 
                className={`border ${colors.border} overflow-hidden relative cursor-pointer hover:shadow-md transition-shadow bg-gradient-to-br ${colors.bg} rounded-xl`}
                onClick={() => {
                  if (index === 0) handleTabChange("pending");
                  else if (index === 1) handleTabChange("transit");
                  else if (index === 2) handleTabChange("delivered");
                }}
              >
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                      <p className="text-3xl font-bold text-somba-primary">
                        {stat.count}
                      </p>
                      <p className="text-xs text-gray-500 flex items-center mt-1">
                        <Icon className="h-3 w-3 mr-1" />
                        {stat.description}
                      </p>
                    </div>
                    <div className={`p-3 bg-gradient-to-br ${colors.icon} rounded-full`}>
                      <Icon className={`h-6 w-6 ${colors.text}`} />
                    </div>
                  </div>
                  <div className={`absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r ${colors.accent}`}></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Contenu des onglets inspiré du DashboardPage */}
        <div className="bg-white rounded-lg shadow-sm border border-somba-primary/10">
          {activeTab === "pending" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-somba-primary">Colis à récupérer</h2>
                <span className="bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-medium px-3 py-1 rounded-full">
                  {pendingOrders.length} commande{pendingOrders.length > 1 ? 's' : ''}
                </span>
              </div>
              <VirtualizedOrderList
                orders={pendingOrders}
                showAction={true}
                processingOrderId={processingOrderId}
                onOrderPickup={handleOrderPickup}
                onConfirmPickup={handleConfirmPickup}
                onDelivery={handleDelivery}
                onRequestShopApproval={handleRequestShopApproval}
                emptyMessage={{
                  icon: Package,
                  title: 'Aucun colis à récupérer',
                  description: 'Tous les colis sont récupérés ou en cours de livraison.'
                }}
              />
            </div>
          )}

          {activeTab === "transit" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-somba-primary">En cours de livraison</h2>
                <span className="bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-medium px-3 py-1 rounded-full">
                  {inTransitOrders.length} commande{inTransitOrders.length > 1 ? 's' : ''}
                </span>
              </div>
              <VirtualizedOrderList
                orders={inTransitOrders}
                showAction={true}
                processingOrderId={processingOrderId}
                onOrderPickup={handleOrderPickup}
                onConfirmPickup={handleConfirmPickup}
                onDelivery={handleDelivery}
                onRequestShopApproval={handleRequestShopApproval}
                emptyMessage={{
                  icon: Truck,
                  title: 'Aucune livraison en cours',
                  description: 'Récupérez des colis pour commencer les livraisons.'
                }}
              />
            </div>
          )}

          {activeTab === "delivered" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-somba-primary">Livraisons terminées</h2>
                <span className="bg-gradient-to-r from-green-500 to-green-600 text-white text-sm font-medium px-3 py-1 rounded-full">
                  {deliveredOrders.length} commande{deliveredOrders.length > 1 ? 's' : ''}
                </span>
              </div>
              <VirtualizedOrderList
                orders={deliveredOrders}
                showAction={false}
                processingOrderId={processingOrderId}
                onOrderPickup={handleOrderPickup}
                onConfirmPickup={handleConfirmPickup}
                onDelivery={handleDelivery}
                onRequestShopApproval={handleRequestShopApproval}
                emptyMessage={{
                  icon: CheckCircle,
                  title: 'Aucune livraison effectuée',
                  description: 'Les livraisons terminées apparaîtront ici.'
                }}
              />
            </div>
          )}

          {activeTab === "scanner" && (
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-somba-primary">Scanner QR Code</h2>
                <span className="bg-gradient-to-r from-purple-500 to-purple-600 text-white text-sm font-medium px-3 py-1 rounded-full">
                  Validation des colis
                </span>
              </div>
              <div className="bg-gradient-to-br from-somba-light/50 to-somba-accent/5 rounded-lg p-6 border border-somba-primary/10">
                <DeliveryQRScanner onCodeValidated={handleQRCodeScanned} />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Modal de vérification de livraison inspiré du DashboardPage */}
      {showVerificationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto border border-somba-primary/10">
            <div className="flex items-center justify-between p-6 border-b border-somba-primary/10 bg-somba-light">
              <h3 className="text-lg font-semibold text-somba-primary">
                Vérification de livraison
              </h3>
              <button
                onClick={closeVerificationModal}
                className="text-gray-400 hover:text-somba-accent"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-6">
                <p className="text-sm text-gray-600 mb-4">
                  Pour confirmer la livraison, vous devez scanner le QR code fourni par l'acheteur.
                </p>
                
                {/* Scanner QR */}
                <div className="space-y-4">
                  <div className="bg-gradient-to-br from-somba-light/50 to-somba-accent/5 rounded-lg p-4 border border-somba-primary/10">
                    <DeliveryQRScanner onCodeValidated={handleQRCodeScannedForDelivery} />
                  </div>
                  {verificationCode && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-3">
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="w-4 h-4 text-green-600" />
                        <span className="text-sm text-green-700">
                          Code scanné : {verificationCode}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Message d'erreur inspiré du DashboardPage */}
                {verificationError && (
                  <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-lg p-3">
                    <div className="flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-red-600" />
                      <span className="text-sm text-red-700">{verificationError}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Actions inspirées du DashboardPage */}
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={closeVerificationModal}
                  className="flex-1 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleVerificationSubmit}
                  disabled={!verificationCode.trim()}
                  className="flex-1 bg-somba-accent hover:bg-somba-accent/90 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirmer la livraison
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal des paramètres du livreur */}
      {showSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-somba-primary/10">
            <div className="flex items-center justify-between p-6 border-b border-somba-primary/10 bg-somba-light">
              <h3 className="text-lg font-semibold text-somba-primary">
                Paramètres du livreur
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-somba-accent"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {/* Informations personnelles du livreur */}
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-somba-primary mb-4 flex items-center">
                  <User className="w-5 h-5 mr-2 text-somba-accent" />
                  Informations personnelles
                </h4>
                <div className="bg-gradient-to-br from-somba-light/50 to-somba-accent/5 rounded-lg p-6 border border-somba-primary/10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-somba-primary mb-2">
                        Nom complet
                      </label>
                      <div className="bg-white border border-somba-primary/10 rounded-md px-3 py-2 text-gray-700">
                        {user?.full_name || 'Non renseigné'}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-somba-primary mb-2">
                        Email
                      </label>
                      <div className="bg-white border border-somba-primary/10 rounded-md px-3 py-2 text-gray-700">
                        {user?.email || 'Non renseigné'}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-somba-primary mb-2">
                        Téléphone
                      </label>
                      <div className="bg-white border border-somba-primary/10 rounded-md px-3 py-2 text-gray-700">
                        {user?.phone_number || 'Non renseigné'}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-somba-primary mb-2">
                        Rôle
                      </label>
                      <div className="bg-gradient-to-r from-orange-100 to-orange-50 border border-orange-200 rounded-md px-3 py-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                          <Truck className="w-3 h-3 mr-1" />
                          Livreur
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Statistiques de livraison */}
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-somba-primary mb-4 flex items-center">
                  <Package className="w-5 h-5 mr-2 text-somba-accent" />
                  Statistiques de livraison
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-gradient-to-br from-amber-50 to-amber-100 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-amber-700 font-medium">À récupérer</p>
                        <p className="text-2xl font-bold text-amber-800">{pendingOrders.length}</p>
                      </div>
                      <Clock className="w-8 h-8 text-amber-600" />
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-blue-700 font-medium">En cours</p>
                        <p className="text-2xl font-bold text-blue-800">{inTransitOrders.length}</p>
                      </div>
                      <Truck className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>
                  <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-green-700 font-medium">Livrés</p>
                        <p className="text-2xl font-bold text-green-800">{deliveredOrders.length}</p>
                      </div>
                      <CheckCircle className="w-8 h-8 text-green-600" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Informations système */}
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-somba-primary mb-4 flex items-center">
                  <Settings className="w-5 h-5 mr-2 text-somba-accent" />
                  Informations système
                </h4>
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-6 border border-gray-200">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        ID utilisateur
                      </label>
                      <div className="bg-white border border-gray-200 rounded-md px-3 py-2 text-sm font-mono text-gray-600">
                        {user?.id || 'N/A'}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Dernière connexion
                      </label>
                      <div className="bg-white border border-gray-200 rounded-md px-3 py-2 text-sm text-gray-600">
                        {new Date().toLocaleDateString('fr-FR')} à {new Date().toLocaleTimeString('fr-FR')}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Statut de connexion
                      </label>
                      <div className="flex items-center">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        <span className="text-sm text-green-700 font-medium">Connecté</span>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Version de l'application
                      </label>
                      <div className="bg-white border border-gray-200 rounded-md px-3 py-2 text-sm text-gray-600">
                        v1.0.0
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setShowSettings(false)}
                  className="flex-1 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                >
                  Fermer
                </Button>
                <Button
                  onClick={handleLogout}
                  className="flex-1 bg-red-500 hover:bg-red-700 text-white"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Déconnexion
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Centre de notifications (bouton flottant + historique) */}
      <DeliveryNotificationCenter />
    </div>
  );
};

export default DeliveryInterface;