import React, { useState } from 'react';
import { Bell, BellOff, Trash2, Settings, CheckCheck, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDeliveryNotifications } from '../hooks/useDeliveryNotifications';
import { DeliveryNotificationSettings } from './DeliveryNotificationSettings';

export const DeliveryNotificationCenter: React.FC = () => {
  const {
    notifications,
    unreadCount,
    clearAllNotifications,
    removeNotification,
    markAsRead
  } = useDeliveryNotifications();
  
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'À l\'instant';
    if (diffMins < 60) return `Il y a ${diffMins} min`;
    if (diffMins < 1440) return `Il y a ${Math.floor(diffMins / 60)}h`;
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_order':
        return '🛒';
      case 'collection_reminder':
        return '📦';
      case 'delivery_ready':
        return '🚚';
      case 'urgent':
        return '🚨';
      default:
        return '🔔';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'new_order':
        return 'bg-orange-50 border-orange-200';
      case 'collection_reminder':
        return 'bg-blue-50 border-blue-200';
      case 'delivery_ready':
        return 'bg-green-50 border-green-200';
      case 'urgent':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <>
      {/* Bouton flottant */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setIsOpen(true)}
          className="relative p-4 bg-blue-600 text-white rounded-full shadow-2xl hover:bg-blue-700 transition-all hover:scale-110"
        >
          <Bell className="w-6 h-6" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center animate-pulse">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </div>

      {/* Panel des notifications */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ backgroundColor: 'rgba(0, 0, 0, 0.4)' }}> {/* modifier le 0.4 pour plus de transparence 0.4=40% */}
          <div className="bg-white rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.3)] border border-gray-200 max-w-2xl w-full max-h-[90vh] flex flex-col">
            {/* En-tête */}
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <Bell className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
                    <p className="text-sm text-gray-600">
                      {unreadCount > 0 ? `${unreadCount} non lu${unreadCount > 1 ? 'es' : ''}` : 'Tout est à jour'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6 text-gray-600" />
                </button>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAsRead()}
                    className="flex items-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors text-sm font-medium"
                  >
                    <CheckCheck className="w-4 h-4" />
                    Tout marquer comme lu
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={clearAllNotifications}
                    className="flex items-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors text-sm font-medium"
                  >
                    <Trash2 className="w-4 h-4" />
                    Tout effacer
                  </button>
                )}
                <button
                  onClick={() => setShowSettings(true)}
                  className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium ml-auto"
                >
                  <Settings className="w-4 h-4" />
                  Paramètres
                </button>
              </div>
            </div>

            {/* Liste des notifications */}
            <div className="flex-1 overflow-y-auto p-4">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <BellOff className="w-16 h-16 text-gray-300 mb-4" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">Aucune notification</h3>
                  <p className="text-sm text-gray-500">Vous serez notifié ici des nouvelles assignations</p>
                  {unreadCount > 0 && (
                    <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-sm text-yellow-800">
                        Le compteur affiche {unreadCount} notification{unreadCount > 1 ? 's' : ''} mais aucune n'est visible.
                      </p>
                      <button
                        onClick={() => {
                          clearAllNotifications();
                          window.location.reload();
                        }}
                        className="mt-2 text-xs text-yellow-700 underline hover:text-yellow-900"
                      >
                        Réinitialiser et recharger
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <>
                <div className="mb-3 pb-3 border-b border-gray-200">
                  <p className="text-sm text-gray-600 text-center">
                    Affichage des {Math.min(5, notifications.length)} dernières notifications
                  </p>
                </div>
                <div className="space-y-3">
                  {notifications.slice(0, 5).map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 rounded-xl border-2 transition-all ${getNotificationColor(notification.type)} ${
                        notification.read ? 'opacity-60' : 'opacity-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="text-2xl flex-shrink-0">
                          {getNotificationIcon(notification.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h4 className="font-bold text-gray-900">{notification.title}</h4>
                            <button
                              onClick={() => removeNotification(notification.id)}
                              className="flex-shrink-0 p-1 hover:bg-white hover:bg-opacity-50 rounded transition-colors"
                            >
                              <X className="w-4 h-4 text-gray-600" />
                            </button>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{notification.message}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">
                              {formatTimestamp(notification.timestamp)}
                            </span>
                            {notification.orderNumber && (
                              <span className="text-xs font-semibold px-2 py-1 bg-white bg-opacity-60 rounded-full">
                                #{notification.orderNumber}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                </>
              )}
            </div>
            
            {/* Lien vers l'historique complet */}
            {notifications.length > 0 && (
              <div className="border-t border-gray-200 p-4">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    navigate('/notifications/history');
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors font-medium"
                >
                  <Bell className="w-4 h-4" />
                  Voir l'historique complet ({notifications.length} notifications)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal des paramètres */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{ backgroundColor: 'rgba(0, 0, 0, 0.8)' }}>
          <DeliveryNotificationSettings onClose={() => setShowSettings(false)} />
        </div>
      )}
    </>
  );
};

