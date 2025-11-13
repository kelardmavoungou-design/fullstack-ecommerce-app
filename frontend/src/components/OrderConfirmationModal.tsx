import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { CheckCircle, CreditCard, Smartphone, Banknote, Truck, Package, MapPin, User, Clock } from "lucide-react";

interface OrderConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  orderData: {
    full_name: string;
    city: string;
    quartier: string;
    arrondissement?: string;
    address: string;
    paymentMethod: string;
    phone_number?: string;
  };
  cartItems: any[];
  total: number;
  deliveryCommission: number;
  loading: boolean;
}

export function OrderConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  orderData,
  cartItems,
  total,
  deliveryCommission,
  loading
}: OrderConfirmationModalProps) {
  if (!isOpen) return null;

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('fr-FR').format(price) + ' F CFA';
  };

  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'stripe': return 'Carte bancaire';
      case 'mobile-money': return 'MTN Mobile Money';
      case 'airtel-money': return 'Airtel Money';
      case 'espece': return 'Paiement à la livraison';
      case 'cash_on_delivery': return 'Paiement à la livraison';
      default: return method;
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'stripe': return <CreditCard className="h-5 w-5" />;
      case 'mobile-money':
      case 'airtel-money': return <Smartphone className="h-5 w-5" />;
      case 'espece':
      case 'cash_on_delivery': return <Banknote className="h-5 w-5" />;
      default: return <CreditCard className="h-5 w-5" />;
    }
  };

  const totalWithDelivery = total + deliveryCommission;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <Card className="border-0 shadow-2xl">
          <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-t-lg">
            <CardTitle className="text-center text-xl flex items-center justify-center gap-2">
              <CheckCircle className="h-6 w-6" />
              Confirmation de commande
            </CardTitle>
          </CardHeader>

          <CardContent className="p-6 space-y-6">
            {/* Customer Information */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <User className="h-4 w-4" />
                Informations client
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Nom complet:</span>
                  <span className="font-medium">{orderData.full_name}</span>
                </div>
                {orderData.phone_number && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">Téléphone:</span>
                    <span className="font-medium">{orderData.phone_number}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Delivery Address */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                Adresse de livraison
              </h3>
              <div className="text-sm text-gray-700">
                {orderData.quartier}, {orderData.arrondissement && `${orderData.arrondissement}, `}{orderData.city}
                {orderData.address && (
                  <div className="mt-1 text-gray-600">
                    {orderData.address}
                  </div>
                )}
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Package className="h-4 w-4" />
                Articles commandés ({cartItems.length})
              </h3>
              <div className="space-y-3">
                {cartItems.map((item) => (
                  <div key={item.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center">
                        <Package className="h-4 w-4 text-gray-600" />
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">{item.name}</p>
                        <p className="text-gray-600">Quantité: {item.quantity}</p>
                      </div>
                    </div>
                    <span className="font-medium">{formatPrice(item.unitPrice * item.quantity)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                {getPaymentMethodIcon(orderData.paymentMethod)}
                Mode de paiement
              </h3>
              <div className="flex items-center gap-2">
                <span className="font-medium">{getPaymentMethodLabel(orderData.paymentMethod)}</span>
              </div>
              {(orderData.paymentMethod === 'espece' || orderData.paymentMethod === 'cash_on_delivery') && (
                <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded text-sm text-green-800">
                  <div className="flex items-center gap-2">
                    <Banknote className="h-4 w-4" />
                    <span className="font-medium">Paiement à la livraison</span>
                  </div>
                  <p className="mt-1">Vous paierez en espèces lors de la réception de votre commande.</p>
                </div>
              )}
            </div>

            {/* Order Summary */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-gray-900 mb-3">Récapitulatif</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Sous-total:</span>
                  <span>{formatPrice(total)}</span>
                </div>
                {deliveryCommission > 0 && (
                  <div className="flex justify-between">
                    <span>Commission de livraison:</span>
                    <span>{formatPrice(deliveryCommission)}</span>
                  </div>
                )}
                <div className="border-t pt-2 mt-2">
                  <div className="flex justify-between font-semibold text-lg">
                    <span>Total:</span>
                    <span className="text-blue-600">{formatPrice(totalWithDelivery)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Delivery Information */}
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                <Truck className="h-4 w-4" />
                Informations de livraison
              </h3>
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-orange-600" />
                  <span>Délai de livraison: 2-3 jours ouvrables</span>
                </div>
                <p>Vous serez notifié par SMS et email du suivi de votre commande.</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                onClick={onClose}
                variant="outline"
                className="flex-1"
                disabled={loading}
              >
                Modifier la commande
              </Button>
              <Button
                onClick={onConfirm}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Traitement...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Confirmer la commande
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}