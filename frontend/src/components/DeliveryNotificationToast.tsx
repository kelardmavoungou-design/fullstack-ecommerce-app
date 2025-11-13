import React, { useEffect, useState } from 'react';
import { X, Bell, Package, Truck, AlertCircle, Star } from 'lucide-react';

interface DeliveryNotificationToastProps {
  id: string;
  type: 'new_order' | 'collection_reminder' | 'delivery_ready' | 'urgent';
  title: string;
  message: string;
  orderNumber?: string;
  priority: 'low' | 'medium' | 'high';
  onClose: (id: string) => void;
  duration?: number;
  onClick?: () => void;
  clickable?: boolean;
}

export const DeliveryNotificationToast: React.FC<DeliveryNotificationToastProps> = ({
  id,
  type,
  title,
  message,
  orderNumber,
  priority,
  onClose,
  duration = 5000,
  onClick,
  clickable = false
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    // Animation d'entrée
    const timer = setTimeout(() => setIsVisible(true), 100);
    
    // Auto-fermeture (la vibration est maintenant gérée dans le hook)
    const closeTimer = setTimeout(() => {
      handleClose();
    }, duration);

    return () => {
      clearTimeout(timer);
      clearTimeout(closeTimer);
    };
  }, [duration]);

  const handleClose = () => {
    setIsLeaving(true);
    setTimeout(() => {
      onClose(id);
    }, 300);
  };

  const handleClick = () => {
    if (clickable && onClick) {
      onClick();
      // Optionnel: fermer la notification après le clic
      handleClose();
    }
  };

  const getToastConfig = () => {
    switch (type) {
      case 'new_order':
        return {
          bgColor: 'bg-orange-50',
          borderColor: 'border-orange-200',
          icon: Bell,
          iconColor: 'text-orange-600',
          titleColor: 'text-orange-900',
          messageColor: 'text-orange-800'
        };
      case 'collection_reminder':
        return {
          bgColor: 'bg-blue-50',
          borderColor: 'border-blue-200',
          icon: Package,
          iconColor: 'text-blue-600',
          titleColor: 'text-blue-900',
          messageColor: 'text-blue-800'
        };
      case 'delivery_ready':
        return {
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
          icon: Truck,
          iconColor: 'text-green-600',
          titleColor: 'text-green-900',
          messageColor: 'text-green-800'
        };
      case 'urgent':
        return {
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          icon: AlertCircle,
          iconColor: 'text-red-600',
          titleColor: 'text-red-900',
          messageColor: 'text-red-800'
        };
      default:
        return {
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          icon: Bell,
          iconColor: 'text-gray-600',
          titleColor: 'text-gray-900',
          messageColor: 'text-gray-800'
        };
    }
  };

  const config = getToastConfig();
  const Icon = config.icon;

  return (
    <div
      className={`
        fixed top-4 right-4 z-50 w-96 p-5 rounded-xl border-2 shadow-2xl transform transition-all duration-500 ease-in-out
        ${config.bgColor} ${config.borderColor}
        ${isVisible && !isLeaving ? 'translate-x-0 opacity-100 scale-100' : 'translate-x-full opacity-0 scale-95'}
        ${priority === 'high' ? 'ring-4 ring-red-400 ring-opacity-75 animate-pulse' : 'ring-2 ring-gray-200 ring-opacity-50'}
        backdrop-blur-sm bg-opacity-95
        ${clickable ? 'cursor-pointer hover:scale-105 hover:shadow-3xl' : ''}
      `}
      onClick={handleClick}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <div className={`p-3 rounded-full ${config.bgColor} border-2 ${config.borderColor} shadow-lg`}>
            <Icon className={`w-6 h-6 ${config.iconColor}`} />
          </div>
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h4 className={`font-bold text-base ${config.titleColor}`}>
                  {title}
                </h4>
                {priority === 'high' && (
                  <Star className="w-5 h-5 text-red-500 fill-current animate-bounce" />
                )}
              </div>
              
              <p className={`text-sm font-medium ${config.messageColor} mb-3 leading-relaxed`}>
                {message}
              </p>
              
              {orderNumber && (
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full bg-white bg-opacity-50 ${config.messageColor}`}>
                    📦 {orderNumber}
                  </span>
                  {clickable && (
                    <span className="text-xs font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded-full">
                      👆 Cliquer pour voir
                    </span>
                  )}
                </div>
              )}
            </div>
            
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleClose();
              }}
              className="flex-shrink-0 p-2 rounded-full hover:bg-white hover:bg-opacity-50 transition-all duration-200 hover:scale-110"
            >
              <X className="w-5 h-5 text-gray-600" />
            </button>
          </div>
          
          {/* Barre de progression */}
          <div className="mt-3">
            <div className="w-full bg-white bg-opacity-30 rounded-full h-1">
              <div 
                className={`h-1 rounded-full transition-all duration-${duration} ease-linear ${
                  type === 'urgent' ? 'bg-red-500' : 
                  type === 'new_order' ? 'bg-orange-500' :
                  type === 'delivery_ready' ? 'bg-green-500' : 'bg-blue-500'
                }`}
                style={{
                  width: isVisible ? '0%' : '100%',
                  animation: `shrink ${duration}ms linear forwards`
                }}
              />
            </div>
          </div>
        </div>
      </div>
      
      <style>{`
        @keyframes shrink {
          from { width: 100%; }
          to { width: 0%; }
        }
      `}</style>
    </div>
  );
};

