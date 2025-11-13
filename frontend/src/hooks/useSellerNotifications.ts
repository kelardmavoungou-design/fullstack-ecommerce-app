import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../components/AuthContext';
import { toast } from 'sonner';
import io from 'socket.io-client';

interface NotificationData {
  orderId: string;
  buyerName: string;
  shopName: string;
  total: number;
  items: Array<{
    productId: number;
    productName: string;
    quantity: number;
    price: number;
  }>;
  timestamp: string;
  message: string;
}

interface Notification {
  id: number;
  type: 'new-order' | 'status-change' | 'approval-request';
  title: string;
  message: string;
  timestamp: string;
  data: any;
}

export const useSellerNotifications = () => {
  const { user } = useAuth();
  const [socket, setSocket] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>(() => {
    // Charger les notifications depuis localStorage au démarrage
    try {
      const saved = localStorage.getItem('seller_notifications');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
      return [];
    }
  });
  const [unreadCount, setUnreadCount] = useState(() => {
    // Charger le compteur depuis localStorage au démarrage
    try {
      const saved = localStorage.getItem('seller_unread_count');
      return saved ? parseInt(saved) : 0;
    } catch (error) {
      console.error('Erreur lors du chargement du compteur:', error);
      return 0;
    }
  });
  const socketRef = useRef<any>(null);

  // Sauvegarder les notifications dans localStorage
  useEffect(() => {
    try {
      localStorage.setItem('seller_notifications', JSON.stringify(notifications));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des notifications:', error);
    }
  }, [notifications]);
  
  // Sauvegarder le compteur dans localStorage
  useEffect(() => {
    try {
      localStorage.setItem('seller_unread_count', unreadCount.toString());
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du compteur:', error);
    }
  }, [unreadCount]);

  useEffect(() => {
    if (!user || user.role !== 'seller') return;

    // Créer la connexion WebSocket
    const newSocket = io('http://localhost:4000', {
      transports: ['polling', 'websocket'],
      timeout: 20000,
      forceNew: true
    });

    setSocket(newSocket);
    socketRef.current = newSocket;

    // Gestion des événements de connexion
    newSocket.on('connect', () => {
      console.log('🔌 WebSocket vendeur connecté avec succès');
      setIsConnected(true);
      
      // Authentifier le vendeur
      newSocket.emit('authenticate', {
        userId: user.id,
        userType: 'seller'
      });
    });

    newSocket.on('authenticated', (data: any) => {
      console.log('✅ Vendeur WebSocket authentifié:', data);
      toast.success('Notifications en temps réel activées', {
        duration: 1000
      });
    });

    // Écouter les nouvelles commandes
    newSocket.on('seller-new-order', (data: NotificationData) => {
      console.log('🛒 Nouvelle commande reçue:', data);
      setUnreadCount(prev => prev + 1);
      
      // Notification toast
      toast.success(`🛒 Nouvelle commande #${data.orderId}`, {
        duration: 6000,
        description: `${data.buyerName} • ${data.shopName} • ${data.total.toLocaleString('fr-FR')} FCFA`,
        action: {
          label: 'Voir',
          onClick: () => {
            // Optionnel: naviguer vers les commandes
            console.log('Redirection vers les commandes');
          }
        }
      });

      // Créer le message avec les noms des produits
      const productNames = data.items.map(item => `${item.productName} (x${item.quantity})`).join(', ');
      const message = data.items.length === 1 
        ? `${data.buyerName} a commandé ${productNames} pour ${data.total.toLocaleString('fr-FR')} FCFA`
        : `${data.buyerName} a commandé ${data.items.length} produits: ${productNames} pour ${data.total.toLocaleString('fr-FR')} FCFA`;

      // Ajouter à la liste des notifications
      const newNotification: Notification = {
        id: Date.now(),
        type: 'new-order',
        title: `Nouvelle commande #${data.orderId}`,
        message: message,
        timestamp: data.timestamp,
        data: data
      };

      setNotifications(prev => [newNotification, ...prev.slice(0, 49)]); // Garder seulement les 50 dernières
    });

    // Écouter les changements de statut de commande
    newSocket.on('seller-order-status-change', (data: any) => {
      console.log('📦 Changement de statut de commande:', data);
      setUnreadCount(prev => prev + 1);
      
      toast.info(`📦 Commande #${data.orderId} - ${data.status}`, {
        duration: 4000,
        description: `Statut mis à jour pour ${data.buyerName}`
      });

      const newNotification: Notification = {
        id: Date.now(),
        type: 'status-change',
        title: `Commande #${data.orderId} - ${data.status}`,
        message: `Le statut de la commande a été mis à jour`,
        timestamp: data.timestamp,
        data: data
      };

      setNotifications(prev => [newNotification, ...prev.slice(0, 49)]);
    });

    // Demande d'approbation de récupération (livreur → vendeur)
    newSocket.on('approval-request', (data: any) => {
      console.log('🛑 Demande d\'approbation reçue (vendeur):', data);
      setUnreadCount(prev => prev + 1);

      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');

      const quickApprove = async () => {
        try {
          const resp = await fetch('http://localhost:4000/api/seller/approvals/approve-pickup', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
              deliveryId: data.deliveryId,
              shopId: data.shopId 
            })
          });
          if (resp.ok) {
            toast.success('✅ Approbation envoyée', {
              description: `La récupération des produits de votre boutique "${data.shopName}" pour la commande #${data.orderId} a été approuvée`
            });
          } else {
            const err = await resp.json().catch(() => ({}));
            toast.error('❌ Erreur lors de l\'approbation', {
              description: err.message || 'Impossible d\'approuver pour le moment'
            });
          }
        } catch (e) {
          console.error('Erreur quickApprove:', e);
          toast.error('❌ Erreur réseau', { description: 'Vérifiez votre connexion' });
        }
      };

      const quickReject = async () => {
        try {
          const resp = await fetch('http://localhost:4000/api/seller/approvals/reject-pickup', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
              deliveryId: data.deliveryId,
              shopId: data.shopId,
              reason: 'Produits non disponibles'
            })
          });
          if (resp.ok) {
            toast.info('ℹ️ Demande refusée', {
              description: `Vous avez refusé la récupération des produits de votre boutique "${data.shopName}"`
            });
          } else {
            const err = await resp.json().catch(() => ({}));
            toast.error('❌ Erreur lors du refus', {
              description: err.message || 'Impossible de refuser pour le moment'
            });
          }
        } catch (e) {
          console.error('Erreur quickReject:', e);
          toast.error('❌ Erreur réseau', { description: 'Vérifiez votre connexion' });
        }
      };

      // Message plus court et lisible pour le toast
      const shortMessage = `Récupération demandée - Cmd #${data.orderId}`;
      const detailedDescription = `Boutique: ${data.shopName}\nClient: ${data.buyerName || 'Non spécifié'}`;

      toast.info(shortMessage, {
        duration: 15000,
        description: detailedDescription,
        action: {
          label: 'Approuver',
          onClick: quickApprove
        }
      });

      // Message structuré pour la notification
      const notificationMessage = data.message || 
        `Le livreur demande l'autorisation de récupérer les produits de "${data.shopName}" pour la commande #${data.orderId}`;

      const newNotification: Notification = {
        id: Date.now(),
        type: 'approval-request',
        title: `Demande d'approbation #${data.orderId}`,
        message: notificationMessage,
        timestamp: new Date().toISOString(),
        data: {
          ...data,
          shortMessage: shortMessage,
          detailedDescription: detailedDescription
        }
      };

      setNotifications(prev => [newNotification, ...prev.slice(0, 49)]);
    });

    // Gestion des erreurs de connexion
    newSocket.on('connect_error', (error: any) => {
      console.error('❌ Erreur de connexion WebSocket:', error);
      setIsConnected(false);
      toast.error('Connexion aux notifications interrompue');
    });

    newSocket.on('disconnect', (reason: any) => {
      console.log('🔌 WebSocket déconnecté:', reason);
      setIsConnected(false);
    });

    // Nettoyage à la déconnexion
    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [user]);

  const markAsRead = () => {
    setUnreadCount(0);
  };

  const clearNotification = (notificationId: number) => {
    setNotifications(prev => {
      const updated = prev.filter(notif => notif.id !== notificationId);
      // Mettre à jour le compteur si on supprime une notification non lue
      const deletedNotification = prev.find(notif => notif.id === notificationId);
      if (deletedNotification && unreadCount > 0) {
        setUnreadCount(prevCount => Math.max(0, prevCount - 1));
      }
      return updated;
    });
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  return {
    isConnected,
    notifications,
    unreadCount,
    markAsRead,
    clearNotification,
    clearAllNotifications
  };
};
