import React, { useState } from 'react';
import DeliveryDashboard from './DeliveryDashboard';
import { DeliveryQRScanner } from './DeliveryQRScanner';
import { AdminOrder } from '../services/adminService';
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';
import { DeliveryNotificationToast } from './DeliveryNotificationToast';
import { DeliveryNotificationCenter } from './DeliveryNotificationCenter';

interface DeliveryManagerProps {
  activeTab?: 'dashboard' | 'scanner';
  adminOrders?: AdminOrder[];
  onOrderUpdate?: (orderId: string, updates: Partial<AdminOrder>) => void;
}

const DeliveryManager: React.FC<DeliveryManagerProps> = ({ 
  activeTab: externalActiveTab,
  adminOrders = [],
  onOrderUpdate
}) => {
  const [internalActiveTab, setInternalActiveTab] = useState<'dashboard' | 'scanner'>('dashboard');

  // Hook pour les notifications
  const {
    notifications,
    addNotification,
    removeNotification
  } = useDeliveryNotifications();

  // Utiliser l'onglet externe si fourni, sinon utiliser l'onglet interne
  const currentTab = externalActiveTab || internalActiveTab;

  const handleQRCodeScanned = (code: string, orderData?: any) => {
    console.log('QR Code scanné:', code, orderData);
    
    // Notification de succès avec notre système personnalisé
    addNotification({
      type: 'delivery_ready',
      title: 'Code QR validé',
      message: `Code QR ${code} scanné avec succès`,
      priority: 'high',
      duration: 5000,
      clickable: true,
      onClick: () => {
        if (!externalActiveTab) {
          setInternalActiveTab('dashboard');
        }
      }
    });
    
    // Optionnel: basculer automatiquement vers le dashboard après un scan réussi
    setTimeout(() => {
      if (!externalActiveTab) {
        setInternalActiveTab('dashboard');
      }
    }, 2000);
  };

  const renderContent = () => {
    switch (currentTab) {
             case 'dashboard':
               return (
                 <DeliveryDashboard
                   onQRCodeScanned={handleQRCodeScanned}
                   adminOrders={adminOrders}
                   onOrderUpdate={onOrderUpdate}
                   notificationFunctions={{
                     addNotification,
                     removeNotification
                   }}
                   isAdminMode={true}
                 />
               );
      case 'scanner':
        return <DeliveryQRScanner onCodeValidated={handleQRCodeScanned} />;
      default:
        return (
          <DeliveryDashboard 
            onQRCodeScanned={handleQRCodeScanned}
            adminOrders={adminOrders}
            onOrderUpdate={onOrderUpdate}
            notificationFunctions={{
              addNotification,
              removeNotification
            }}
            isAdminMode={true}
          />
        );
    }
  };

  return (
    <>
      {/* Conteneur des notifications toast */}
      <div className="fixed top-16 right-6 z-50 space-y-3 max-w-md">
        {notifications.map((notification) => (
          <DeliveryNotificationToast
            key={notification.id}
            id={notification.id}
            type={notification.type}
            title={notification.title}
            message={notification.message}
            orderNumber={notification.orderNumber}
            priority={notification.priority}
            duration={notification.duration}
            onClose={removeNotification}
            onClick={notification.onClick}
            clickable={notification.clickable}
          />
        ))}
      </div>
      
      {/* Centre de notifications (bouton flottant + historique) */}
      <DeliveryNotificationCenter />
      
      {renderContent()}
    </>
  );
};

export default DeliveryManager;
