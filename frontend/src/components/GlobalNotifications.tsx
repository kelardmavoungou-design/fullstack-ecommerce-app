import React from 'react';
import { useNotifications } from '../contexts/NotificationContext';

const GlobalNotifications: React.FC = () => {
  const { notifications, removeNotification } = useNotifications();

  console.log('GlobalNotifications - notifications:', notifications);

  if (notifications.length === 0) return null;

  return (
    <div className="fixed top-24 right-4 z-[99999] space-y-2 pointer-events-none">
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={`p-4 rounded-lg shadow-xl border-l-4 max-w-sm backdrop-blur-sm pointer-events-auto ${
            notification.isLeaving 
              ? 'notification-exit' 
              : 'notification-enter'
          } ${
            notification.type === 'success' 
              ? 'bg-green-50/95 border-green-500 text-green-800'
              : notification.type === 'error'
              ? 'bg-red-50/95 border-red-500 text-red-800'
              : notification.type === 'warning'
              ? 'bg-yellow-50/95 border-yellow-500 text-yellow-800'
              : 'bg-blue-50/95 border-blue-500 text-blue-800'
          }`}
        >
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <p className="text-sm font-medium">{notification.message}</p>
              <p className="text-xs opacity-75 mt-1">
                {notification.timestamp.toLocaleTimeString()}
              </p>
            </div>
            <button
              onClick={() => removeNotification(notification.id)}
              className="ml-2 text-gray-400 hover:text-gray-600 text-lg leading-none"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default GlobalNotifications;
