import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  QrCode, 
  Key, 
  Camera, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Package,
  MapPin,
  User,
  Phone,
  Clock
} from 'lucide-react';
import { toast } from 'sonner';

interface Order {
  id: string;
  orderNumber: string;
  customer: {
    name: string;
    phone: string;
    address: string;
  };
  totalAmount: number;
  validationCode: string;
  qrCode: string;
  estimatedDelivery: string;
}

interface DeliveryValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  onValidationSuccess: (orderId: string, validationMethod: 'qr' | 'code') => void;
}

export const DeliveryValidationModal: React.FC<DeliveryValidationModalProps> = ({
  isOpen,
  onClose,
  order,
  onValidationSuccess
}) => {
  const [validationMethod, setValidationMethod] = useState<'qr' | 'code'>('qr');
  const [inputCode, setInputCode] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [scannedCode, setScannedCode] = useState('');

  const handleCodeValidation = async () => {
    if (!order) return;

    setIsValidating(true);
    
    // Simulation de validation
    await new Promise(resolve => setTimeout(resolve, 1000));

    const isValid = inputCode.trim().toUpperCase() === order.validationCode.toUpperCase();
    
    if (isValid) {
      toast.success('Code validé avec succès !', {
        description: 'Livraison confirmée'
      });
      onValidationSuccess(order.id, 'code');
      onClose();
      setInputCode('');
    } else {
      toast.error('Code invalide', {
        description: 'Vérifiez le code fourni par le client'
      });
    }
    
    setIsValidating(false);
  };

  const handleQRScan = (code: string) => {
    if (!order) return;

    setScannedCode(code);
    
    if (code === order.qrCode) {
      toast.success('QR Code validé avec succès !', {
        description: 'Livraison confirmée'
      });
      onValidationSuccess(order.id, 'qr');
      onClose();
      setScannedCode('');
    } else {
      toast.error('QR Code invalide', {
        description: 'Le QR Code ne correspond pas à cette commande'
      });
    }
  };

  if (!order) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Validation de livraison
          </DialogTitle>
          <DialogDescription>
            Confirmez la livraison en scannant le QR code ou en saisissant le code secret du client
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informations de la commande */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Informations commande</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-gray-500" />
                    <span className="font-medium">{order.orderNumber}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-500" />
                    <span>{order.customer.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <span>{order.customer.phone}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-gray-500 mt-0.5 flex-shrink-0" />
                    <span className="text-xs">{order.customer.address}</span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-2">Montant & Timing</h3>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-2xl font-bold text-green-600">
                      {order.totalAmount.toLocaleString('fr-FR')} €
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-500" />
                    <span>Livraison prévue: {new Date(order.estimatedDelivery).toLocaleString('fr-FR')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Méthodes de validation */}
          <Tabs value={validationMethod} onValueChange={(value) => setValidationMethod(value as 'qr' | 'code')}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="qr" className="flex items-center gap-2">
                <QrCode className="w-4 h-4" />
                Scanner QR
              </TabsTrigger>
              <TabsTrigger value="code" className="flex items-center gap-2">
                <Key className="w-4 h-4" />
                Code secret
              </TabsTrigger>
            </TabsList>

            <TabsContent value="qr" className="space-y-4">
              <div className="text-center">
                <div className="mx-auto w-64 h-64 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                  <div className="text-center">
                    <QrCode className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">Zone de scan QR</p>
                    <p className="text-xs text-gray-500 mt-1">Pointez vers le QR code du client</p>
                  </div>
                </div>
                
                <Button
                  onClick={() => {
                    // Simulation d'un scan réussi
                    handleQRScan(order.qrCode);
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Simuler le scan QR
                </Button>
              </div>

              {scannedCode && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-green-800 font-medium">Code scanné: {scannedCode}</span>
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="code" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Code de validation du client
                  </label>
                  <Input
                    placeholder="Saisissez le code secret"
                    value={inputCode}
                    onChange={(e) => setInputCode(e.target.value.toUpperCase())}
                    className="text-center text-lg font-mono"
                    maxLength={10}
                  />
                  <p className="text-xs text-gray-500 mt-2 text-center">
                    Le client doit vous fournir ce code pour confirmer la livraison
                  </p>
                </div>

                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-blue-900 text-sm">Instructions</p>
                      <p className="text-blue-800 text-sm mt-1">
                        Demandez au client de vous donner le code de validation affiché dans son interface. 
                        Ce code est unique à chaque commande et garantit la sécurité de la livraison.
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleCodeValidation}
                  disabled={!inputCode.trim() || isValidating}
                  className="w-full bg-green-600 hover:bg-green-700 text-white"
                >
                  {isValidating ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Validation en cours...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Valider et confirmer la livraison
                    </>
                  )}
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          {/* Codes de référence */}
          <div className="border-t pt-4">
            <h4 className="font-medium text-gray-900 mb-3">Codes de référence pour cette commande</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">Code de validation</p>
                <p className="font-mono font-bold text-lg">{order.validationCode}</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-xs text-gray-600 mb-1">QR Code</p>
                <p className="font-mono font-bold text-lg">{order.qrCode}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button 
              onClick={() => {
                // Validation directe sans code (pour les cas d'urgence)
                toast.success('Livraison confirmée sans validation', {
                  description: 'Mode urgence activé'
                });
                onValidationSuccess(order.id, 'code');
                onClose();
              }}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <AlertCircle className="w-4 h-4 mr-2" />
              Validation d'urgence
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

