import React, { useState, useEffect, useRef, useCallback } from 'react';
import { DeliveryOrderCard } from './DeliveryOrderCard';

// Accept any order type (admin or delivery mode)
interface OrderItem {
  id: string | number;
  [key: string]: any;
}

interface VirtualizedOrderListProps {
  orders: OrderItem[];
  showAction?: boolean;
  processingOrderId: string | null;
  onOrderPickup: (orderId: string) => void;
  onConfirmPickup: (orderId: string) => void;
  onDelivery: (orderId: string) => void;
  onRequestShopApproval?: (shopId: number, deliveryId: number, orderId: string) => Promise<void>;
  emptyMessage?: {
    icon: React.ComponentType<any>;
    title: string;
    description: string;
  };
}

export const VirtualizedOrderList: React.FC<VirtualizedOrderListProps> = ({
  orders,
  showAction = true,
  processingOrderId,
  onOrderPickup,
  onConfirmPickup,
  onDelivery,
  onRequestShopApproval,
  emptyMessage,
}) => {
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 20 });
  const containerRef = useRef<HTMLDivElement>(null);
  const itemHeight = 450; // Hauteur estimée d'une carte de commande

  // Gestion du scroll pour virtualisation simple
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    
    const scrollTop = containerRef.current.scrollTop;
    const containerHeight = containerRef.current.clientHeight;
    
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - 5);
    const end = Math.min(
      orders.length,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + 5
    );
    
    setVisibleRange({ start, end });
  }, [orders.length, itemHeight]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    
    container.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial calculation
    
    return () => container.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // État vide
  if (orders.length === 0) {
    if (!emptyMessage) return null;
    const Icon = emptyMessage.icon;
    return (
      <div className="text-center py-12">
        <div className="mx-auto w-16 h-16 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mb-4">
          <Icon className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-medium text-somba-primary mb-2">{emptyMessage.title}</h3>
        <p className="text-gray-600">{emptyMessage.description}</p>
      </div>
    );
  }

  // Pour les petites listes (< 20 items), affichage simple
  if (orders.length <= 20) {
    return (
      <div className="space-y-6">
        {orders.map((order) => (
          <DeliveryOrderCard
            key={order.id}
            order={order as any} // Type assertion to support both admin and delivery orders
            showAction={showAction}
            processingOrderId={processingOrderId}
            onOrderPickup={onOrderPickup}
            onConfirmPickup={onConfirmPickup}
            onDelivery={onDelivery}
            onRequestShopApproval={onRequestShopApproval}
          />
        ))}
      </div>
    );
  }

  // Pour les longues listes, virtualisation simplifiée
  const totalHeight = orders.length * itemHeight;
  const visibleOrders = orders.slice(visibleRange.start, visibleRange.end);
  const offsetY = visibleRange.start * itemHeight;

  return (
    <div
      ref={containerRef}
      className="overflow-y-auto"
      style={{ height: 'calc(100vh - 400px)', position: 'relative' }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          <div className="space-y-6">
            {visibleOrders.map((order) => (
              <DeliveryOrderCard
                key={order.id}
                order={order as any} // Type assertion to support both admin and delivery orders
                showAction={showAction}
                processingOrderId={processingOrderId}
                onOrderPickup={onOrderPickup}
                onConfirmPickup={onConfirmPickup}
                onDelivery={onDelivery}
                onRequestShopApproval={onRequestShopApproval}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

