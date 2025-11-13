import { useState, useCallback, useEffect } from 'react';
import { useDeliveryNotificationSettings } from './useDeliveryNotificationSettings';

interface Notification {
  id: string;
  type: 'new_order' | 'collection_reminder' | 'delivery_ready' | 'urgent';
  title: string;
  message: string;
  orderNumber?: string;
  priority: 'low' | 'medium' | 'high';
  duration?: number;
  onClick?: () => void;
  clickable?: boolean;
  timestamp: string;
  read?: boolean;
}

const NOTIFICATIONS_STORAGE_KEY = 'delivery_notifications';
const UNREAD_COUNT_STORAGE_KEY = 'delivery_unread_count';

export const useDeliveryNotifications = () => {
  const { settings } = useDeliveryNotificationSettings();
  
  // Charger les notifications depuis localStorage au démarrage
  const [notifications, setNotifications] = useState<Notification[]>(() => {
    try {
      const saved = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error('Erreur lors du chargement des notifications:', error);
      return [];
    }
  });
  
  const [unreadCount, setUnreadCount] = useState(() => {
    try {
      const saved = localStorage.getItem(UNREAD_COUNT_STORAGE_KEY);
      return saved ? parseInt(saved) : 0;
    } catch (error) {
      console.error('Erreur lors du chargement du compteur non lu:', error);
      return 0;
    }
  });
  
  // Sauvegarder les notifications dans localStorage
  useEffect(() => {
    try {
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des notifications:', error);
    }
  }, [notifications]);
  
  // Sauvegarder le compteur non lu dans localStorage
  useEffect(() => {
    try {
      localStorage.setItem(UNREAD_COUNT_STORAGE_KEY, unreadCount.toString());
    } catch (error) {
      console.error('Erreur lors de la sauvegarde du compteur:', error);
    }
  }, [unreadCount]);

  // Synchroniser le compteur avec les notifications réelles au chargement
  useEffect(() => {
    const actualUnreadCount = notifications.filter(n => !n.read).length;
    if (actualUnreadCount !== unreadCount) {
      console.log(`🔄 Synchronisation du compteur: ${unreadCount} → ${actualUnreadCount}`);
      setUnreadCount(actualUnreadCount);
    }
  }, []); // Exécuter une seule fois au montage

  const addNotification = useCallback((notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    // Ne pas afficher si les toasts sont désactivés
    if (!settings.showToasts) {
      return '';
    }

    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toISOString();
    const newNotification: Notification = { 
      ...notification, 
      id, 
      timestamp,
      read: false 
    };
    
    // Limiter le nombre de notifications selon les paramètres
    setNotifications(prev => {
      const updated = [newNotification, ...prev];
      return updated.slice(0, settings.maxNotifications);
    });
    
    // Incrémenter le compteur de notifications non lues
    setUnreadCount(prev => prev + 1);
    
    // Son de notification selon la priorité et les paramètres
    if (settings.soundEnabled && typeof window !== 'undefined') {
      try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        // Fréquences différentes selon la priorité
        const frequencies = {
          low: 800,
          medium: 1000,
          high: 1200
        };
        
        oscillator.frequency.setValueAtTime(frequencies[notification.priority], audioContext.currentTime);
        oscillator.type = 'sine';
        
        // Utiliser le volume des paramètres
        gainNode.gain.setValueAtTime(settings.soundVolume, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.3);
        
        // Son supplémentaire pour les notifications urgentes
        if (notification.priority === 'high') {
          setTimeout(() => {
            const oscillator2 = audioContext.createOscillator();
            const gainNode2 = audioContext.createGain();
            
            oscillator2.connect(gainNode2);
            gainNode2.connect(audioContext.destination);
            
            oscillator2.frequency.setValueAtTime(1400, audioContext.currentTime);
            oscillator2.type = 'sine';
            
            gainNode2.gain.setValueAtTime(settings.soundVolume, audioContext.currentTime);
            gainNode2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
            
            oscillator2.start(audioContext.currentTime);
            oscillator2.stop(audioContext.currentTime + 0.2);
          }, 400);
        }
      } catch (error) {
        // Fallback silencieux si les sons ne fonctionnent pas
        console.log('Son de notification non disponible');
      }
    }
    
    // Vibration pour les notifications importantes selon les paramètres
    if (settings.vibrationEnabled && notification.priority === 'high' && 'vibrate' in navigator) {
      navigator.vibrate([200, 100, 200]);
    }
    
    // Auto-suppression après la durée spécifiée
    if (settings.autoClose && notification.duration !== 0) {
      const duration = notification.duration || settings.durations[notification.priority];
      setTimeout(() => {
        removeNotification(id);
      }, duration);
    }
    
    return id;
  }, [settings]);

  const removeNotification = useCallback((id: string) => {
    setNotifications(prev => {
      const notification = prev.find(n => n.id === id);
      // Si la notification n'était pas lue, décrémenter le compteur
      if (notification && !notification.read) {
        setUnreadCount(prevCount => Math.max(0, prevCount - 1));
      }
      return prev.filter(notification => notification.id !== id);
    });
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
    setUnreadCount(0);
  }, []);
  
  const markAsRead = useCallback((id?: string) => {
    if (id) {
      // Marquer une notification spécifique comme lue
      setNotifications(prev => prev.map(n => 
        n.id === id ? { ...n, read: true } : n
      ));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } else {
      // Marquer toutes comme lues
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    }
  }, []);

  // Fonctions utilitaires pour les types de notifications courants
  const notifyNewOrder = useCallback((orderNumber: string, customerName: string, onClick?: () => void) => {
    return addNotification({
      type: 'new_order',
      title: 'Nouvelle commande assignée',
      message: `Commande ${orderNumber} assignée pour ${customerName}`,
      orderNumber,
      priority: 'high',
      duration: settings.durations.high,
      onClick,
      clickable: !!onClick
    });
  }, [addNotification, settings.durations.high]);

  const notifyCollectionReminder = useCallback((shopName: string, orderNumber: string, onClick?: () => void) => {
    return addNotification({
      type: 'collection_reminder',
      title: 'Rappel de collecte',
      message: `N'oubliez pas de récupérer les produits chez ${shopName}`,
      orderNumber,
      priority: 'medium',
      duration: settings.durations.medium,
      onClick,
      clickable: !!onClick
    });
  }, [addNotification, settings.durations.medium]);

  const notifyDeliveryReady = useCallback((orderNumber: string, customerName: string, onClick?: () => void) => {
    return addNotification({
      type: 'delivery_ready',
      title: 'Prêt à livrer',
      message: `Commande ${orderNumber} prête pour livraison chez ${customerName}`,
      orderNumber,
      priority: 'high',
      duration: settings.durations.high,
      onClick,
      clickable: !!onClick
    });
  }, [addNotification, settings.durations.high]);

  const notifyUrgent = useCallback((title: string, message: string, orderNumber?: string, onClick?: () => void) => {
    return addNotification({
      type: 'urgent',
      title,
      message,
      orderNumber,
      priority: 'high',
      duration: settings.durations.high,
      onClick,
      clickable: !!onClick
    });
  }, [addNotification, settings.durations.high]);

  return {
    notifications,
    unreadCount,
    addNotification,
    removeNotification,
    clearAllNotifications,
    markAsRead,
    notifyNewOrder,
    notifyCollectionReminder,
    notifyDeliveryReady,
    notifyUrgent
  };
};

