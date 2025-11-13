import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle, Copy, Check, User, Phone } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog';
import { toast } from 'sonner';
import QRCode from 'react-qr-code';
import orderService from '../services/orderService';

interface CashPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  shippingAddress: string;
  deliveryCode?: string; // Code fourni directement lors de la création de commande
  assignedDeliveryPerson?: {
    id: number;
    name: string;
    phone: string;
    email?: string;
    avatar?: string;
    status: 'available' | 'busy' | 'offline';
  };
}

export function CashPaymentModal({
  isOpen,
  onClose,
  orderId,
  orderNumber,
  totalAmount,
  shippingAddress,
  deliveryCode,
  assignedDeliveryPerson
}: CashPaymentModalProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [isLoadingDelivery, setIsLoadingDelivery] = useState(false);
  const [validationCode, setValidationCode] = useState<string>(deliveryCode || '');
  const [isLoadingCode, setIsLoadingCode] = useState(!deliveryCode);
  
  // Local state for assigned delivery person (fallback if not provided via props)
  const [deliveryPerson, setDeliveryPerson] = useState<CashPaymentModalProps['assignedDeliveryPerson'] | null>(
    assignedDeliveryPerson || null
  );
  const [orderBreakdown, setOrderBreakdown] = useState<{ subtotal: number; deliveryCommission: number; total: number } | null>(null);

  // Fonction pour formater les montants sans les ".00" pour les entiers
  const formatAmount = (amount: number) => {
    const formatted = amount % 1 === 0 
      ? amount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })
      : amount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return formatted;
  };

  // Keep local state in sync with prop
  useEffect(() => {
    setDeliveryPerson(assignedDeliveryPerson || null);
  }, [assignedDeliveryPerson]);

  // Mettre à jour le code de validation si fourni en prop
  useEffect(() => {
    if (deliveryCode) {
      console.log('✅ Code de validation reçu en prop:', deliveryCode);
      setValidationCode(deliveryCode);
      setIsLoadingCode(false);
    }
  }, [deliveryCode]);

  // Fetch assigned delivery person on open (always fetch to keep fresh state)
  useEffect(() => {
    let isMounted = true;
    const loadAssignedDeliveryPerson = async () => {
      if (!isOpen || !orderId) return;
      setIsLoadingDelivery(true);
      try {
        const res = await orderService.getOrderDeliveryPerson(orderId);
        if (isMounted) {
          setDeliveryPerson(res.success ? (res.data || null) : null);
        }
      } catch (e) {
        // Silent fail; we keep showing the placeholder
        console.error('Erreur lors du chargement du livreur assigné:', e);
      } finally {
        if (isMounted) setIsLoadingDelivery(false);
      }
    };
    loadAssignedDeliveryPerson();
    return () => {
      isMounted = false;
    };
  }, [isOpen, orderId]);

  // Polling to refresh delivery person info while modal is open, until found (max ~1 min)
  const deliveryPollAttempts = useRef<number>(0);
  useEffect(() => {
    if (!isOpen || !!deliveryPerson || !orderId) return;

    deliveryPollAttempts.current = 0;
    const intervalId = setInterval(async () => {
      try {
        deliveryPollAttempts.current += 1;
        const res = await orderService.getOrderDeliveryPerson(orderId);
        if (res.success && res.data) {
          setDeliveryPerson(res.data);
          clearInterval(intervalId);
        }
        // Stop polling after 12 attempts (~60s)
        if (deliveryPollAttempts.current >= 12) {
          clearInterval(intervalId);
        }
      } catch (e) {
        // Ignore errors during polling to avoid noisy logs
      }
    }, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, [isOpen, orderId, deliveryPerson]);

  // Fetch order breakdown and delivery_code from backend
  useEffect(() => {
    let isMounted = true;
    const loadOrderDetails = async () => {
      if (!isOpen || !orderId) {
        if (isMounted) {
          setOrderBreakdown(null);
          // Ne pas réinitialiser validationCode si déjà fourni en prop
          if (!deliveryCode) {
            setValidationCode('');
          }
          setIsLoadingCode(false);
        }
        return;
      }
      
      // Si le code est déjà fourni en prop, ne pas le charger depuis l'API
      if (!deliveryCode) {
        setIsLoadingCode(true);
      }
      
      try {
        const res = await orderService.getOrderById(orderId);
        if (isMounted) {
          if (res.success && res.data) {
            const order: any = res.data;
            
            // Récupérer le delivery_code depuis le backend seulement si pas fourni en prop
            if (!deliveryCode) {
              const backendDeliveryCode = order.delivery_code || '';
              console.log('🔍 Code de validation depuis API:', backendDeliveryCode || 'AUCUN');
              setValidationCode(backendDeliveryCode);
            }
            
            // Calculer le récapitulatif de commande
            const deliveryCommission = Number(order.delivery_commission || 0);
            let subtotal = 0;
            if (Array.isArray(order.items) && order.items.length > 0) {
              subtotal = order.items.reduce((sum: number, it: any) => sum + Number(it.price || 0) * Number(it.quantity || 1), 0);
            } else {
              const backendTotal = Number(order.total || 0);
              subtotal = backendTotal > 0 ? backendTotal - deliveryCommission : Math.max(0, Number(totalAmount || 0) - deliveryCommission);
            }
            const total = Number(order.total || subtotal + deliveryCommission);
            setOrderBreakdown({ subtotal, deliveryCommission, total });
          } else {
            if (!deliveryCode) {
              setValidationCode('');
            }
            setOrderBreakdown({ subtotal: Math.max(0, Number(totalAmount || 0)), deliveryCommission: 0, total: Math.max(0, Number(totalAmount || 0)) });
          }
          setIsLoadingCode(false);
        }
      } catch (e) {
        console.error('Erreur lors du chargement des détails de commande:', e);
        if (isMounted) {
          if (!deliveryCode) {
            setValidationCode('');
          }
          setOrderBreakdown({ subtotal: Math.max(0, Number(totalAmount || 0)), deliveryCommission: 0, total: Math.max(0, Number(totalAmount || 0)) });
          setIsLoadingCode(false);
        }
      }
    };
    loadOrderDetails();
    return () => {
      isMounted = false;
    };
  }, [isOpen, orderId, totalAmount, deliveryCode]);

  // Generate QR code data (compatible with backend validation)
  // Utilise le delivery_code récupéré depuis le backend
  const qrCodeData = React.useMemo(() => {
    if (!validationCode) {
      return JSON.stringify({
        orderId: orderId,
        orderNumber: orderNumber,
        deliveryCode: 'LOADING',
        total: totalAmount,
        buyerId: null,
        shopId: null,
        timestamp: new Date().toISOString()
      });
    }
    
    return JSON.stringify({
      orderId: orderId,
      orderNumber: orderNumber,
      deliveryCode: validationCode, // Code récupéré depuis le backend
      total: totalAmount,
      buyerId: null, // Sera rempli par le backend
      shopId: null,  // Sera rempli par le backend
      timestamp: new Date().toISOString()
    });
  }, [orderId, orderNumber, validationCode, totalAmount]);

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
      toast.success('Copié dans le presse-papiers');
    } catch (err) {
      toast.error('Erreur lors de la copie');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-7xl w-[98vw] md:w-[95vw] lg:w-[90vw] max-h-[95vh] overflow-y-auto">
        <DialogTitle className="sr-only">Paiement en espèces - {orderNumber}</DialogTitle>
        <DialogDescription className="sr-only">
          Modal de paiement en espèces avec code QR et code de validation pour la commande {orderNumber}
        </DialogDescription>
        <div className="flex flex-col lg:flex-row h-full">
          {/* Left side - QR Code and Payment Info */}
          <div className="flex-1 p-4 lg:p-6 flex flex-col items-center justify-center bg-gray-50">
            {/* Success Icon */}
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>

            {/* Payment Title */}
            <h2 className="text-xl font-bold text-gray-900 mb-3">Paiement en espèces</h2>
            <p className="text-gray-600 text-center mb-6 text-sm max-w-sm">
              Présentez ce code QR au livreur pour confirmer votre paiement en espèces lors de la livraison
            </p>

            {/* Current Date/Time */}
            <div className="text-center mb-4">
              <p className="text-xs text-gray-500">
                {new Date().toLocaleDateString('fr-FR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>

            {/* QR Code Display */}
            <div className="bg-white p-6 rounded-xl shadow-lg border-2 border-gray-200 mb-4">
              <div className="w-48 h-48 bg-white rounded-lg border border-gray-300 flex items-center justify-center">
                <QRCode
                  value={qrCodeData}
                  size={160}
                  style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                  viewBox={`0 0 256 256`}
                />
              </div>
            </div>

            {/* QR Code Label */}
            <p className="text-center text-gray-600 font-medium mb-4">Scannez ce code QR</p>

            {/* Order Number */}
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-1">Numéro de commande</p>
              <p className="text-lg font-mono font-bold text-gray-900">{orderNumber}</p>
            </div>

            {/* Validation Code Display */}
            <div className="bg-white rounded-lg p-4 border-2 border-green-200 w-full max-w-sm mb-4">
              <div className="text-center space-y-2">
                {isLoadingCode ? (
                  <>
                    <div className="text-2xl font-mono font-bold text-gray-400 tracking-wider animate-pulse">
                      ••••••
                    </div>
                    <p className="text-sm text-gray-500 font-medium">Chargement du code...</p>
                  </>
                ) : validationCode ? (
                  <>
                    <div className="text-2xl font-mono font-bold text-green-700 tracking-wider">
                      {validationCode}
                    </div>
                    <p className="text-sm text-green-600 font-medium">Code de validation SOMBAGO</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-green-300 text-green-700 hover:bg-green-100"
                      onClick={() => copyToClipboard(validationCode)}
                    >
                      {copiedCode ? (
                        <>
                          <Check className="h-4 w-4 mr-2" />
                          Code copié !
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" />
                          Copier le code
                        </>
                      )}
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-mono font-bold text-red-500 tracking-wider">
                      N/A
                    </div>
                    <p className="text-sm text-red-600 font-medium">Code non disponible</p>
                  </>
                )}
              </div>
            </div>

            {/* Order Details */}
            <div className="bg-white rounded-lg p-4 border border-gray-200 w-full max-w-sm">
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Montant total:</span>
                  <span className="text-lg font-bold text-green-600">{formatAmount(totalAmount)} FCFA</span>
                </div>
                <div className="pt-2 border-t border-gray-100">
                  <span className="text-sm font-medium text-gray-700">Adresse de livraison:</span>
                  <p className="text-sm text-gray-600 mt-1">{shippingAddress}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right side - Order Progress */}
          <div className="w-full lg:w-80 bg-white border-t lg:border-t-0 lg:border-l border-gray-200 p-4">
            <div className="space-y-4">
              {/* Progress Steps */}
              <div className="space-y-3">
                {/* Step 1 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-sm font-bold">1</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">Préparation de commande</h3>
                    <p className="text-xs text-gray-600">Votre commande est en cours de préparation</p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-gray-500 text-sm font-bold">2</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 text-sm">Expédition</h3>
                    <p className="text-xs text-gray-600">Expédition sous 1-2 jours ouvrables</p>
                  </div>
                </div>

                {/* Delivery & Payment Section */}
                <div className="bg-green-50 border border-green-200 rounded-lg p-3 mt-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                      <CheckCircle className="h-3 w-3 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-green-800 text-sm">Livraison & Paiement</h3>
                      <p className="text-xs text-green-600">Paiement en espèces à la réception</p>
                    </div>
                  </div>
                </div>

                {/* Features */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center">
                      <CheckCircle className="h-2 w-2 text-green-600" />
                    </div>
                    <div>
                      <h4 className="text-xs font-medium text-gray-900">Paiement sécurisé</h4>
                      <p className="text-xs text-gray-600">Transaction tracée et sécurisée</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                      <CheckCircle className="h-2 w-2 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="text-xs font-medium text-gray-900">Suivi en temps réel</h4>
                      <p className="text-xs text-gray-600">Notifications de livraison</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-purple-100 rounded-full flex items-center justify-center">
                      <CheckCircle className="h-2 w-2 text-purple-600" />
                    </div>
                    <div>
                      <h4 className="text-xs font-medium text-gray-900">Livraison estimée</h4>
                      <p className="text-xs text-gray-600">2-3 jours ouvrables</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Order Summary */}
              <div className="bg-gray-50 rounded-lg p-3 mt-4">
                <h4 className="font-semibold text-gray-900 text-sm mb-2">Récapitulatif</h4>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Commande:</span>
                    <span className="font-medium">{orderNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Sous-total produits:</span>
                    <span className="font-medium text-gray-900">
                      {formatAmount(orderBreakdown?.subtotal ?? Math.max(0, Number(totalAmount)))} FCFA
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Commission de livraison:</span>
                    <span className="font-medium text-orange-600">
                      {formatAmount(orderBreakdown?.deliveryCommission ?? 0)} FCFA
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-gray-200">
                    <span className="text-gray-900 font-semibold">Montant total:</span>
                    <span className="font-semibold text-gray-900">
                      {formatAmount(orderBreakdown?.total ?? Number(totalAmount))} FCFA
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Paiement:</span>
                    <span className="font-medium">Espèces</span>
                  </div>
                </div>
              </div>

              {/* Delivery Person Section */}
              <div className="bg-gradient-to-br from-[#003333]/5 to-[#FF6600]/10 rounded-lg p-3 mt-4 border border-[#003333]/20">
                <h4 className="font-semibold text-gray-900 text-sm mb-3 flex items-center">
                  <User className="h-4 w-4 mr-2 text-[#003333]" />
                  Votre livreur
                </h4>
                {isLoadingDelivery && !deliveryPerson && (
                  <p className="text-xs text-gray-500 mb-2">Mise à jour des informations du livreur...</p>
                )}
                
                {deliveryPerson ? (
                  <div className="space-y-3">
                    {/* Avatar et informations du livreur */}
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        {deliveryPerson?.avatar ? (
                          <img 
                            src={deliveryPerson.avatar} 
                            alt={`Photo de ${deliveryPerson.name}`}
                            className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-lg"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.nextElementSibling?.classList.remove('hidden');
                            }}
                          />
                        ) : null}
                        
                        {/* Avatar de fallback */}
                        <div className={`w-12 h-12 bg-somba-primary from-[#003333] to-[#FF6600] rounded-full flex items-center justify-center shadow-lg border-2 border-white ${
                          deliveryPerson?.avatar ? 'hidden' : ''
                        }`}>
                          <span className="text-white font-bold text-sm">
                            {deliveryPerson.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                          </span>
                        </div>

                        {/* Indicateur de statut */}
                        <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white shadow-sm ${
                          deliveryPerson.status === 'available' ? 'bg-[#00AA00]' : 
                          deliveryPerson.status === 'busy' ? 'bg-[#FF6600]' : 'bg-gray-500'
                        }`}></div>
                      </div>
                      
                      <div className="flex-1">
                        <h5 className="font-semibold text-[#003333] text-sm">{deliveryPerson.name}</h5>
                        <div className="flex items-center text-xs text-gray-600 mt-1">
                          <Phone className="w-3 h-3 mr-1" />
                          {deliveryPerson.phone}
                        </div>
                      </div>
                    </div>

                    {/* Badge de statut */}
                  </div>
                ) : (
                  <div className="text-center py-4">
                    <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center mx-auto mb-3">
                      <User className="w-6 h-6 text-gray-500" />
                    </div>
                    <p className="text-sm text-gray-600 font-medium">Aucun livreur n'a été assigné à votre commande</p>
                    <p className="text-xs text-gray-500 mt-1">Un livreur sera assigné prochainement</p>
                  </div>
                )}
              </div>

              {/* Help Section */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mt-4">
                <div className="flex items-start gap-2">
                  <div className="w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">?</span>
                  </div>
                  <div>
                    <h4 className="font-medium text-blue-900 text-xs mb-1">Besoin d'aide ?</h4>
                    <ul className="text-xs text-blue-800 space-y-1">
                      <li>• Conservez ce code QR jusqu'à la livraison</li>
                      <li>• Le livreur confirmera le paiement</li>
                      <li>• Contactez le support en cas de problème</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t">
                <Button
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 text-sm"
                  onClick={onClose}
                >
                  Retour à l'accueil
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}