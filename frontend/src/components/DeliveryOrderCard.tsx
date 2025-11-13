import React, { memo, useMemo, useState } from 'react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import {
  Package,
  MapPin,
  Clock,
  CheckCircle,
  AlertCircle,
  Calendar,
  User,
  QrCode,
  Truck,
  Navigation,
  Phone,
} from 'lucide-react';
import { ShopProductsSection } from './ShopProductsSection';

interface DeliveryOrder {
  id: string;
  orderNumber?: string;
  buyer_name: string;
  buyer_email?: string;
  buyer_phone?: string;
  shop_name: string;
  shop_id?: number;
  seller_name: string;
  total: number;
  status: string;
  created_at: string;
  shipping_address?: string;
  items?: any[];
  shops?: {
    [shopId: number]: {
      approvalStatus?: string;
    };
  };
  delivery?: {
    id: number;
    status: string;
    assigned_at?: string;
    picked_up_at?: string;
    delivered_at?: string;
    validation_code?: string;
    notes?: string;
  };
}

interface DeliveryOrderCardProps {
  order: DeliveryOrder;
  showAction?: boolean;
  processingOrderId: string | null;
  onOrderPickup: (orderId: string) => void;
  onConfirmPickup: (orderId: string) => void;
  onDelivery: (orderId: string) => void;
  onRequestShopApproval?: (shopId: number, deliveryId: number, orderId: string) => Promise<void>;
}

const getStatusConfig = (status: string) => {
  switch (status) {
    case 'pending':
      return {
        color: 'bg-amber-50 text-amber-700 border-amber-200',
        icon: Clock,
        label: 'En attente de récupération',
      };
    case 'confirmed':
      return {
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: Package,
        label: 'Confirmée - Prête à récupérer',
      };
    case 'processing':
      return {
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: Package,
        label: 'En cours de préparation',
      };
    case 'shipped':
      return {
        color: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: Truck,
        label: 'En cours de livraison',
      };
    case 'delivered':
      return {
        color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: CheckCircle,
        label: 'Livré',
      };
    case 'cancelled':
      return {
        color: 'bg-red-50 text-red-700 border-red-200',
        icon: AlertCircle,
        label: 'Annulée',
      };
    default:
      return {
        color: 'bg-slate-50 text-slate-700 border-slate-200',
        icon: AlertCircle,
        label: status,
      };
  }
};

export const DeliveryOrderCard: React.FC<DeliveryOrderCardProps> = memo(
  ({ order, showAction = true, processingOrderId, onOrderPickup, onConfirmPickup, onDelivery, onRequestShopApproval }) => {
    const [showConfirmPickupDialog, setShowConfirmPickupDialog] = useState(false);
    const statusConfig = getStatusConfig(order.status);
    const StatusIcon = statusConfig.icon;

    // Fonction pour ouvrir Google Maps avec l'adresse de livraison
    const handleOpenMap = () => {
      if (order.shipping_address) {
        const encodedAddress = encodeURIComponent(order.shipping_address);
        const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
        window.open(googleMapsUrl, '_blank');
      }
    };

    // Fonction pour contacter l'acheteur
    const handleContactBuyer = () => {
      if (order.buyer_phone) {
        // Nettoyer le numéro de téléphone (supprimer espaces et caractères spéciaux)
        const cleanPhone = order.buyer_phone.replace(/[^0-9+]/g, '');
        window.location.href = `tel:${cleanPhone}`;
      }
    };

    // Grouper les produits par boutique
    const productsByShop = useMemo(() => {
      if (!order.items || order.items.length === 0) return new Map();
      
      const grouped = new Map<number, {
        shopId: number;
        shopName: string;
        sellerName: string;
        products: any[];
        approvalStatus?: string;
      }>();

      order.items.forEach((item: any) => {
        const shopId = item.shop_id || order.shop_id || 0;
        const shopName = item.shop_name || order.shop_name || 'Boutique inconnue';
        const sellerName = item.seller_name || order.seller_name || 'Vendeur inconnu';

        if (!grouped.has(shopId)) {
          // Récupérer le statut d'approbation spécifique à la boutique depuis la structure shops
          let approvalStatus = 'en_attente';
          if (order.shops && order.shops[shopId]) {
            approvalStatus = order.shops[shopId].approvalStatus || 'en_attente';
          }

          grouped.set(shopId, {
            shopId,
            shopName,
            sellerName,
            products: [],
            approvalStatus
          });
        }

        grouped.get(shopId)!.products.push(item);
      });

      return grouped;
    }, [order.items, order.shop_id, order.shop_name, order.seller_name, order.shops]);

    // Vérifier si toutes les boutiques sont approuvées
    const allShopsApproved = useMemo(() => {
      return Array.from(productsByShop.values()).every(
        shop => shop.approvalStatus === 'approuvé' || shop.approvalStatus === 'collecte_en_cours'
      );
    }, [productsByShop]);

    // Vérifier si la commande est livrée
    const isDelivered = useMemo(() => {
      return order.status === 'delivered' || order.delivery?.status === 'livré';
    }, [order.status, order.delivery?.status]);

    // Gérer la confirmation de récupération des produits
    const handleConfirmPickupClick = () => {
      setShowConfirmPickupDialog(true);
    };

    const handleConfirmPickupResponse = (confirmed: boolean) => {
      setShowConfirmPickupDialog(false);
      if (confirmed) {
        onConfirmPickup(order.id.toString());
      }
    };

    return (
      <div
        data-order-id={order.id}
        className="bg-white border border-somba-primary/10 rounded-lg shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden"
      >
        {/* Header de la commande */}
        <div className="px-6 py-4 border-b border-somba-primary/10 bg-somba-light">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <span className="text-lg font-bold text-somba-primary">#{order.id}</span>
                <Badge className={`${statusConfig.color} font-medium px-2 py-1 text-xs`}>
                  <StatusIcon className="w-3 h-3 mr-1" />
                  {statusConfig.label}
                </Badge>
              </div>
            </div>
            <div className="text-sm text-gray-500">
              {new Date(order.created_at).toLocaleDateString('fr-FR')} à{' '}
              {new Date(order.created_at).toLocaleTimeString('fr-FR')}
            </div>
          </div>
        </div>

        <div className="p-6">
          {/* Informations client */}
          <div className="flex items-start space-x-4 mb-6">
            <div className="flex-shrink-0">
              <div className="w-12 h-12 bg-gradient-to-br from-somba-accent/20 to-somba-accent/10 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-somba-accent" />
              </div>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-somba-primary">{order.buyer_name}</h3>
              <div className="flex items-start space-x-2 mt-1">
                <MapPin className="w-4 h-4 text-somba-accent mt-0.5 flex-shrink-0" />
                <p className="text-sm text-gray-600 leading-relaxed">{order.shipping_address}</p>
              </div>
              <div className="flex items-center space-x-2 mt-2">
                <Calendar className="w-4 h-4 text-somba-accent" />
                <span className="text-sm font-medium text-somba-accent">
                  Commande créée le {new Date(order.created_at).toLocaleDateString('fr-FR')}
                </span>
              </div>

              {/* Boutons Itinéraire et Contacter */}
              <div className="flex items-center gap-3 mt-4">
                <Button
                  onClick={handleOpenMap}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium shadow-md hover:shadow-lg transition-all duration-200"
                  disabled={!order.shipping_address}
                >
                  <Navigation className="w-4 h-4 mr-2" />
                  Itinéraire
                </Button>
                <Button
                  onClick={handleContactBuyer}
                  className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-medium shadow-md hover:shadow-lg transition-all duration-200"
                  disabled={!order.buyer_phone}
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Contacter
                </Button>
              </div>
            </div>
          </div>

          {/* Informations de la commande */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-somba-primary uppercase tracking-wide">
                Boutiques et Produits
              </h4>
              {productsByShop.size > 1 && (
                <span className="text-xs bg-gradient-to-r from-purple-100 to-purple-50 text-purple-700 px-3 py-1 rounded-full font-medium">
                  {productsByShop.size} boutiques
                </span>
              )}
            </div>

            {/* Afficher les produits groupés par boutique */}
            {Array.from(productsByShop.values()).map((shop, index) => (
              <ShopProductsSection
                key={`${shop.shopId}-${index}`}
                shopId={shop.shopId}
                shopName={shop.shopName}
                sellerName={shop.sellerName}
                products={shop.products}
                deliveryId={order.delivery?.id || 0}
                orderId={order.id}
                approvalStatus={shop.approvalStatus}
                onRequestApproval={onRequestShopApproval || (async () => {})}
                isProcessing={processingOrderId === order.id}
                showActions={showAction}
                isDelivered={isDelivered}
              />
            ))}

            {/* Total général de la commande */}
            <div className="bg-gradient-to-r from-somba-light to-somba-accent/10 border-2 border-somba-primary/20 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Package className="w-5 h-5 text-somba-primary" />
                  <span className="text-base font-bold text-somba-primary">Total de la commande:</span>
                </div>
                <span className="text-2xl font-bold text-somba-accent">
                  {order.total.toLocaleString('fr-FR')} F CFA
                </span>
              </div>
            </div>
          </div>

          {/* Actions de livraison */}
          {showAction && (
            <div className="mt-6 pt-6 border-t border-somba-primary/10">
              {/* Bouton de confirmation après approbation du vendeur */}
              {(order.delivery?.status === 'pending' || order.delivery?.status === 'en_attente' || order.delivery?.status === 'en_attente_approbation_vendeur') && allShopsApproved && (
                <>
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg p-4 mb-4 animate-pulse">
                    <div className="flex items-start space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="text-sm font-semibold text-green-800 mb-1">
                          ✅ Approbation reçue !
                        </h4>
                        <p className="text-sm text-green-700">
                          Le vendeur a approuvé la récupération de tous les produits. 
                          Cliquez sur le bouton ci-dessous après avoir récupéré physiquement les colis.
                        </p>
                      </div>
                    </div>
                  </div>
                  <Button
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold shadow-lg"
                    onClick={handleConfirmPickupClick}
                    disabled={processingOrderId === order.id.toString()}
                  >
                    {processingOrderId === order.id.toString() ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Confirmation en cours...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-5 h-5 mr-2" />
                        Confirmer la récupération des produits
                      </>
                    )}
                  </Button>
                </>
              )}

              {/* Action pour livrer la commande */}
              {(order.status === 'shipped' ||
                order.delivery?.status === 'collecte_en_cours' ||
                order.delivery?.status === 'en_route') && (
                <>
                  <div className="bg-gradient-to-r from-somba-accent/5 to-somba-accent/10 border border-somba-accent/20 rounded-lg p-4 mb-4">
                    <div className="flex items-start space-x-3">
                      <AlertCircle className="w-5 h-5 text-somba-accent mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="text-sm font-semibold text-somba-primary mb-1">
                          Vérification requise
                        </h4>
                        <p className="text-sm text-gray-700">
                          Vous devez scanner le QR code ou saisir le code de vérification fourni
                          par l'acheteur pour confirmer la livraison.
                        </p>
                      </div>
                    </div>
                  </div>
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-medium"
                    onClick={() => onDelivery(order.id.toString())}
                  >
                    <QrCode className="w-4 h-4 mr-2" />
                    Vérifier et confirmer la livraison
                  </Button>
                </>
              )}

              {/* Commande livrée */}
              {order.status === 'delivered' && (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <h4 className="text-sm font-semibold text-green-800">
                        Commande livrée avec succès
                      </h4>
                      <p className="text-sm text-green-700">
                        Cette commande a été livrée et confirmée.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Dialogue de confirmation de récupération */}
        <Dialog open={showConfirmPickupDialog} onOpenChange={setShowConfirmPickupDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center space-x-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span>Confirmer la récupération</span>
              </DialogTitle>
              <DialogDescription>
                Avez-vous bien reçu les produits de cette commande ?
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4 py-4">
              <p className="text-sm text-gray-700">
                Veuillez confirmer que vous avez bien récupéré tous les produits auprès du vendeur avant de continuer.
              </p>
            </div>

            <div className="flex items-center justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => handleConfirmPickupResponse(false)}
              >
                Non
              </Button>
              <Button
                className="bg-green-500 hover:bg-green-600 text-white"
                onClick={() => handleConfirmPickupResponse(true)}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Oui, j'ai bien reçu
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  },
  (prevProps, nextProps) => {
    // Optimisation: Ne re-render que si ces propriétés changent
    return (
      prevProps.order.id === nextProps.order.id &&
      prevProps.order.status === nextProps.order.status &&
      prevProps.order.delivery?.status === nextProps.order.delivery?.status &&
      prevProps.processingOrderId === nextProps.processingOrderId &&
      prevProps.showAction === nextProps.showAction
    );
  }
);

DeliveryOrderCard.displayName = 'DeliveryOrderCard';

