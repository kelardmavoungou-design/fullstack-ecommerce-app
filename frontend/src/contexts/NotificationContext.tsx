import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface Notification {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
  timestamp: Date;
  isLeaving?: boolean;
}

interface NotificationContextType {
  notifications: Notification[];
  addNotification: (message: string, type?: 'info' | 'success' | 'error' | 'warning') => void;
  removeNotification: (id: string) => void;
  clearAllNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = (message: string, type: 'info' | 'success' | 'error' | 'warning' = 'info') => {
    const id = Date.now().toString();
    const notification: Notification = {
      id,
      message,
      type,
      timestamp: new Date(),
      isLeaving: false
    };
    
    console.log('NotificationContext - Adding notification:', notification);
    setNotifications(prev => {
      const newNotifications = [...prev, notification];
      console.log('NotificationContext - New notifications array:', newNotifications);
      return newNotifications;
    });
    
    // Supprimer la notification après 5 secondes avec animation
    setTimeout(() => {
      setNotifications(prev => prev.map(n => 
        n.id === id ? { ...n, isLeaving: true } : n
      ));
      
      // Supprimer complètement après l'animation
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }, 300);
    }, 5000);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.map(n => 
      n.id === id ? { ...n, isLeaving: true } : n
    ));
    
    // Supprimer complètement après l'animation
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 300);
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  return (
    <NotificationContext.Provider value={{
      notifications,
      addNotification,
      removeNotification,
      clearAllNotifications
    }}>
      {children}
    </NotificationContext.Provider>
  );
};
