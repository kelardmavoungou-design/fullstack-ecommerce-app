import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { 
  QrCode, 
  Key, 
  Camera, 
  CheckCircle, 
  XCircle,
  Package,
  MapPin,
  User,
  Store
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
  status: 'pending' | 'processing' | 'assigned' | 'in_transit' | 'delivered' | 'cancelled';
  createdAt: string;
  estimatedDelivery: string;
  shops: Array<{
    id: number;
    name: string;
    address: string;
    products: string[];
    status: 'pending' | 'collected' | 'delivered';
  }>;
  qrCode: string;
  validationCode: string;
  assignedDeliveryPerson?: {
    id: number;
    name: string;
    phone: string;
  };
}

interface DeliveryQRScannerProps {
  onCodeValidated?: (code: string, orderData?: any) => void;
}

export function DeliveryQRScanner({ onCodeValidated }: DeliveryQRScannerProps) {
  const [scanMode, setScanMode] = useState<'qr' | 'manual'>('qr');
  const [manualCode, setManualCode] = useState('');
  const [scannedCode, setScannedCode] = useState('');
  const [orderData, setOrderData] = useState<Order | null>(null);
  const [showOrderDetails, setShowOrderDetails] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    return () => {
      // Nettoyer le stream vidéo au démontage
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const startCamera = async () => {
    try {
      setIsScanning(true);
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'environment', // Utiliser la caméra arrière
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Erreur lors de l\'accès à la caméra:', error);
      toast.error('Impossible d\'accéder à la caméra');
      setIsScanning(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  const validateCode = async (code: string) => {
    try {
      // Vérifier si c'est un code QR JSON ou un code de validation simple
      let qrCodeData = code;
      
      // Essayer de parser le code comme JSON (code QR complet)
      try {
        const parsedCode = JSON.parse(code);
        if (parsedCode.orderId && parsedCode.deliveryCode) {
          qrCodeData = code; // C'est un code QR complet
        } else {
          throw new Error('Not a complete QR code');
        }
      } catch {
        // C'est probablement un code de validation simple
        qrCodeData = code;
      }

      // Appel API pour valider le code QR
      const response = await fetch('http://localhost:4000/api/payments/validate-qr', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        },
        body: JSON.stringify({ qrCodeData })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        // Transformer les données de l'API en format Order
        const orderData: Order = {
          id: result.order.id.toString(),
          orderNumber: result.order.orderNumber,
          customer: {
            name: result.order.buyer.name,
            phone: result.order.buyer.phone,
            address: result.order.shippingAddress
          },
          totalAmount: parseFloat(result.order.total),
          status: result.order.status as any,
          createdAt: new Date().toISOString(),
          estimatedDelivery: new Date().toISOString(),
          shops: [
            {
              id: 1,
              name: result.order.shop.name,
              address: result.order.shop.address,
              products: ['Produits de la commande'],
              status: 'collected'
            }
          ],
          qrCode: code,
          validationCode: result.order.deliveryCode,
          assignedDeliveryPerson: {
            id: 1,
            name: 'Livreur actuel',
            phone: '+242 6XX XX XX'
          }
        };

        setOrderData(orderData);
        setShowOrderDetails(true);
        toast.success('Code validé avec succès !');
      } else {
        toast.error(result.message || 'Code invalide ou commande non trouvée');
      }
    } catch (error) {
      console.error('Erreur lors de la validation:', error);
      toast.error('Erreur lors de la validation du code');
    }
  };

  const handleManualValidation = () => {
    if (!manualCode.trim()) {
      toast.error('Veuillez saisir un code');
      return;
    }
    validateCode(manualCode.trim());
  };

  const confirmDelivery = async () => {
    if (!orderData) return;

    setIsConfirming(true);
    try {
      console.log('🚚 Confirmation de livraison pour commande:', orderData.id);
      
      // Appeler l'API pour vérifier le code de livraison et marquer comme livré
      const response = await fetch('http://localhost:4000/api/payments/verify-delivery', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        },
        body: JSON.stringify({
          orderId: parseInt(orderData.id),
          deliveryCode: orderData.validationCode
        })
      });

      const result = await response.json();

      if (response.ok && result.success !== false) {
        toast.success(`Livraison confirmée pour la commande ${orderData.orderNumber}`);
        console.log('✅ Livraison confirmée avec succès');
        
        if (onCodeValidated) {
          onCodeValidated(orderData.qrCode, orderData);
        }
        
        setShowOrderDetails(false);
        setOrderData(null);
        setScannedCode('');
        setManualCode('');
      } else {
        toast.error(result.message || 'Erreur lors de la confirmation de livraison');
        console.error('❌ Erreur:', result.message);
      }
    } catch (error) {
      console.error('❌ Erreur lors de la confirmation de livraison:', error);
      toast.error('Erreur lors de la confirmation de livraison');
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="text-center">
        <h1 className="text-2xl font-bold text-somba-primary mb-2">Scanner de livraison</h1>
        <p className="text-gray-600">Scannez le code QR ou saisissez le code de validation du client</p>
      </div>

      {/* Sélection du mode */}
      <div className="flex justify-center space-x-4">
        <Button
          variant={scanMode === 'qr' ? 'default' : 'outline'}
          onClick={() => setScanMode('qr')}
          className={scanMode === 'qr' ? 'bg-somba-accent hover:bg-somba-accent/90' : ''}
        >
          <QrCode className="h-4 w-4 mr-2" />
          Scanner QR
        </Button>
        <Button
          variant={scanMode === 'manual' ? 'default' : 'outline'}
          onClick={() => setScanMode('manual')}
          className={scanMode === 'manual' ? 'bg-somba-accent hover:bg-somba-accent/90' : ''}
        >
          <Key className="h-4 w-4 mr-2" />
          Saisie manuelle
        </Button>
      </div>

      {/* Mode Scanner QR */}
      {scanMode === 'qr' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Camera className="h-5 w-5 mr-2" />
              Scanner QR Code
            </CardTitle>
            <CardDescription>
              Pointez la caméra vers le code QR du client
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Zone de scan */}
              <div className="relative bg-gray-100 rounded-lg overflow-hidden h-80 max-w-md mx-auto">
                {isScanning ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <QrCode className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                      <p className="text-gray-600 text-sm">Appuyez sur "Démarrer la caméra" pour scanner</p>
                    </div>
                  </div>
                )}
                
              </div>

              {/* Boutons de contrôle */}
              <div className="flex justify-center space-x-4">
                {!isScanning ? (
                  <Button onClick={startCamera} className="bg-somba-accent hover:bg-somba-accent/90">
                    <Camera className="h-4 w-4 mr-2" />
                    Démarrer la caméra
                  </Button>
                ) : (
                  <Button onClick={stopCamera} variant="outline">
                    <XCircle className="h-4 w-4 mr-2" />
                    Arrêter la caméra
                  </Button>
                )}
              </div>

              {scannedCode && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center">
                    <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                    <span className="text-green-800 font-medium">Code scanné: {scannedCode}</span>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Mode saisie manuelle */}
      {scanMode === 'manual' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Key className="h-5 w-5 mr-2" />
              Saisie manuelle
            </CardTitle>
            <CardDescription>
              Saisissez le code de validation fourni par le client
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Input
                  placeholder="Saisissez le code de validation"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                  className="text-center text-lg font-mono"
                  maxLength={10}
                />
                <p className="text-sm text-gray-500 mt-2 text-center">
                  Le code est généralement composé de lettres et chiffres
                </p>
              </div>
              
              <Button 
                onClick={handleManualValidation}
                className="w-full bg-somba-accent hover:bg-somba-accent/90"
                disabled={!manualCode.trim()}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Valider le code
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog de détails de commande */}
      <Dialog open={showOrderDetails} onOpenChange={setShowOrderDetails}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Package className="h-5 w-5 mr-2" />
              Détails de la commande
            </DialogTitle>
            <DialogDescription>
              Vérifiez les informations avant de confirmer la livraison
            </DialogDescription>
          </DialogHeader>

          {orderData && (
            <div className="space-y-4">
              {/* Informations de base */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Numéro de commande</p>
                  <p className="font-bold text-lg">{orderData.orderNumber}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Montant</p>
                  <p className="font-bold text-lg text-somba-primary">
                    {orderData.totalAmount % 1 === 0 
                      ? orderData.totalAmount.toLocaleString('fr-FR', { maximumFractionDigits: 0 })
                      : orderData.totalAmount.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                    } FCFA
                  </p>
                </div>
              </div>

              {/* Informations client */}
              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-3 flex items-center">
                  <User className="h-4 w-4 mr-2" />
                  Informations client
                </h4>
                <div className="space-y-2">
                  <p><span className="font-medium">Nom:</span> {orderData.customer.name}</p>
                  <p><span className="font-medium">Téléphone:</span> {orderData.customer.phone}</p>
                  <p className="flex items-start">
                    <MapPin className="h-4 w-4 mr-1 mt-0.5 flex-shrink-0" />
                    <span className="font-medium">Adresse:</span> {orderData.customer.address}
                  </p>
                </div>
              </div>

              {/* Statut des boutiques */}
              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-3 flex items-center">
                  <Store className="h-4 w-4 mr-2" />
                  Boutiques visitées ({orderData.shops.length})
                </h4>
                <div className="space-y-2">
                  {orderData.shops.map((shop) => (
                    <div key={shop.id} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <p className="font-medium">{shop.name}</p>
                        <p className="text-sm text-gray-600">{shop.products.join(', ')}</p>
                      </div>
                      <Badge className={shop.status === 'collected' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                        {shop.status === 'collected' ? 'Récupéré' : 'En attente'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Codes de validation */}
              <div className="border rounded-lg p-4">
                <h4 className="font-medium mb-3">Codes de validation</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Code QR</p>
                    <p className="font-mono text-sm bg-gray-100 p-2 rounded">{orderData.qrCode}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Mot de passe</p>
                    <p className="font-mono text-lg font-bold bg-gray-100 p-2 rounded">{orderData.validationCode}</p>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={() => setShowOrderDetails(false)}
                  disabled={isConfirming}
                >
                  Annuler
                </Button>
                <Button 
                  onClick={confirmDelivery}
                  className="bg-green-600 hover:bg-green-700"
                  disabled={isConfirming}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {isConfirming ? 'Confirmation en cours...' : 'Confirmer la livraison'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}