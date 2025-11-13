import React, { useState } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Store, MapPin, Package, Clock, CheckCircle, AlertTriangle, Lock } from 'lucide-react';
import { api } from '../services/api';

interface ShopProduct {
  product_id: number;
  product_name: string;
  name?: string;
  quantity: number;
  price: number;
  image?: string;
  shop_id?: number;
}

interface ShopProductsSectionProps {
  shopId: number;
  shopName: string;
  sellerName: string;
  products: ShopProduct[];
  deliveryId: number;
  orderId: string;
  approvalStatus?: 'en_attente' | 'en_attente_approbation_vendeur' | 'approuvé' | 'refusé';
  onRequestApproval: (shopId: number, deliveryId: number, orderId: string) => Promise<void>;
  isProcessing?: boolean;
  showActions?: boolean;
  isDelivered?: boolean;
}

export const ShopProductsSection: React.FC<ShopProductsSectionProps> = ({
  shopId,
  shopName,
  sellerName,
  products,
  deliveryId,
  orderId,
  approvalStatus = 'en_attente',
  onRequestApproval,
  isProcessing = false,
  showActions = true,
  isDelivered = false,
}) => {
  const [isRequesting, setIsRequesting] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  const handleRequestApproval = async (e?: React.MouseEvent) => {
    // Empêcher la propagation de l'événement pour éviter les conflits avec d'autres éléments
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
    }
    
    // Afficher la modal de mot de passe au lieu d'envoyer directement
    setShowPasswordModal(true);
    setPasswordError('');
    setPassword('');
  };

  const handlePasswordVerification = async (e?: React.MouseEvent) => {
    // Empêcher complètement le comportement par défaut
    if (e) {
      e.preventDefault();
      e.stopPropagation();
      e.nativeEvent.stopImmediatePropagation();
    }

    if (!password.trim()) {
      setPasswordError('Veuillez saisir votre mot de passe');
      return;
    }

    setIsRequesting(true);
    setPasswordError(''); // Effacer l'erreur précédente

    try {
      // Vérifier le mot de passe avec l'API
      const response = await api.post('/auth/verify-password', {
        password: password
      });

      if (response.status === 200 && response.data) {
        // Mot de passe correct - procéder avec la demande d'approbation
        try {
          await onRequestApproval(shopId, deliveryId, orderId);
          // Seulement si tout réussit, fermer la modal
          setShowPasswordModal(false);
          setPassword('');
          setPasswordError('');
        } catch (approvalError) {
          console.error('Erreur lors de l\'envoi de la demande:', approvalError);
          setPasswordError('Erreur lors de l\'envoi de la demande');
        }
      } else {
        // Réponse invalide - afficher erreur
        setPasswordError('Erreur inattendue lors de la vérification');
      }
    } catch (error: any) {
      console.error('Error verifying password:', error);
      // En cas d'erreur, SEULEMENT afficher le message d'erreur
      if (error.response?.status === 401) {
        setPasswordError('Mot de passe incorrect');
      } else if (error.response?.status === 400) {
        setPasswordError(error.response.data?.message || 'Mot de passe invalide');
      } else if (error.response?.status >= 500) {
        setPasswordError('Erreur du serveur. Veuillez réessayer plus tard.');
      } else if (!error.response) {
        setPasswordError('Erreur de connexion. Vérifiez votre connexion internet.');
      } else {
        setPasswordError('Erreur lors de la vérification du mot de passe');
      }
      // NE RIEN FAIRE D'AUTRE - juste afficher l'erreur
    } finally {
      setIsRequesting(false);
    }
  };

  const closePasswordModal = () => {
    setShowPasswordModal(false);
    setPassword('');
    setPasswordError('');
  };


  const getStatusConfig = () => {
    // Si la commande est livrée, afficher le statut "Livré"
    if (isDelivered) {
      return {
        color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        icon: CheckCircle,
        label: 'Livré',
        description: 'Commande livrée avec succès',
      };
    }

    switch (approvalStatus) {
      case 'en_attente':
        return {
          color: 'bg-gray-100 text-gray-700 border-gray-300',
          icon: Clock,
          label: 'En attente de demande',
          description: 'Cliquez pour demander l\'approbation du vendeur',
        };
      case 'en_attente_approbation_vendeur':
        return {
          color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
          icon: Clock,
          label: 'En attente d\'approbation',
          description: 'Le vendeur doit approuver la récupération',
        };
      case 'approuvé':
        return {
          color: 'bg-green-100 text-green-800 border-green-300',
          icon: CheckCircle,
          label: 'Approuvé',
          description: 'Vous pouvez récupérer les produits',
        };
      case 'refusé':
        return {
          color: 'bg-red-100 text-red-800 border-red-300',
          icon: AlertTriangle,
          label: 'Refusé',
          description: 'Le vendeur a refusé la récupération',
        };
      default:
        return {
          color: 'bg-gray-100 text-gray-700 border-gray-300',
          icon: Clock,
          label: 'En attente',
          description: '',
        };
    }
  };

  const statusConfig = getStatusConfig();
  const StatusIcon = statusConfig.icon;
  const totalShop = products.reduce((sum, p) => sum + (p.quantity * p.price), 0);

  return (
    <>
    <div className="border border-somba-primary/20 rounded-lg p-4 bg-gradient-to-br from-white to-somba-light/30 mb-4">
      {/* Header de la boutique */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start space-x-3 flex-1">
          <div className="w-10 h-10 bg-gradient-to-br from-somba-accent/20 to-somba-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <Store className="w-5 h-5 text-somba-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-base font-bold text-somba-primary truncate">{shopName}</h4>
            <p className="text-sm text-gray-600 flex items-center mt-1">
              <MapPin className="w-3 h-3 mr-1 flex-shrink-0" />
              <span className="truncate">Vendeur: {sellerName}</span>
            </p>
          </div>
        </div>
        
        {/* Badge de statut */}
        <Badge className={`${statusConfig.color} font-medium px-3 py-1 text-xs whitespace-nowrap ml-2`}>
          <StatusIcon className="w-3 h-3 mr-1" />
          {statusConfig.label}
        </Badge>
      </div>

      {/* Liste des produits */}
      <div className="space-y-2 mb-4 bg-white/50 rounded-md p-3">
        <div className="flex items-center space-x-2 mb-2">
          <Package className="w-4 h-4 text-somba-accent" />
          <span className="text-sm font-semibold text-somba-primary">
            Produits ({products.length})
          </span>
        </div>
        {products.map((product, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between text-sm py-2 border-b border-gray-100 last:border-0"
          >
            <div className="flex items-center space-x-2 flex-1 min-w-0">
              <div className="w-1.5 h-1.5 bg-somba-accent rounded-full flex-shrink-0"></div>
              <span className="text-gray-700 truncate">{product.product_name || product.name}</span>
            </div>
            <div className="text-somba-accent font-medium whitespace-nowrap ml-2">
              {product.quantity}x {product.price.toLocaleString('fr-FR')} F
            </div>
          </div>
        ))}
        
        {/* Sous-total de la boutique */}
        <div className="flex items-center justify-between pt-2 mt-2 border-t border-somba-primary/20">
          <span className="text-sm font-semibold text-somba-primary">Sous-total boutique:</span>
          <span className="text-base font-bold text-somba-accent">
            {totalShop.toLocaleString('fr-FR')} F CFA
          </span>
        </div>
      </div>

      {/* Message de description du statut */}
      {statusConfig.description && (
        <div className={`text-xs p-3 rounded-md mb-3 ${
          isDelivered ? 'bg-emerald-50 text-emerald-700' :
          approvalStatus === 'en_attente' ? 'bg-blue-50 text-blue-700' :
          approvalStatus === 'en_attente_approbation_vendeur' ? 'bg-yellow-50 text-yellow-700' :
          approvalStatus === 'approuvé' ? 'bg-green-50 text-green-700' :
          'bg-red-50 text-red-700'
        }`}>
          <p className="flex items-start">
            <StatusIcon className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />
            <span>{statusConfig.description}</span>
          </p>
        </div>
      )}

      {/* Bouton d'action selon le statut */}
      {!isDelivered && approvalStatus === 'en_attente' && showActions && (
        <Button
          onClick={(e) => handleRequestApproval(e)}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          disabled={isRequesting || isProcessing}
          className="w-full bg-somba-accent hover:bg-somba-accent/90 text-white font-medium"
          type="button"
        >
          {isRequesting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Envoi en cours...
            </>
          ) : (
            <>
              <Store className="w-4 h-4 mr-2" />
              Demander l'approbation au vendeur
            </>
          )}
        </Button>
      )}

      {!isDelivered && approvalStatus === 'en_attente_approbation_vendeur' && (
        <div className="bg-gradient-to-r from-yellow-50 to-amber-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-start space-x-2">
            <Clock className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-yellow-800 mb-1">
                En attente de la réponse du vendeur
              </p>
              <p className="text-yellow-700">
                Vous serez notifié dès que le vendeur aura répondu à votre demande.
              </p>
            </div>
          </div>
        </div>
      )}

      {!isDelivered && approvalStatus === 'approuvé' && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-lg p-3">
          <div className="flex items-start space-x-2">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-green-800 mb-1">
                Récupération autorisée
              </p>
              <p className="text-green-700">
                Le vendeur a approuvé. Vous pouvez récupérer les produits de cette boutique.
              </p>
            </div>
          </div>
        </div>
      )}

      {!isDelivered && approvalStatus === 'refusé' && (
        <div className="bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold text-red-800 mb-1">
                Récupération refusée
              </p>
              <p className="text-red-700">
                Le vendeur a refusé la récupération. Contactez le vendeur pour plus d'informations.
              </p>
            </div>
          </div>
        </div>
      )}

    </div>

    {/* Modal de vérification du mot de passe - placée en dehors de la div principale */}
    <Dialog open={showPasswordModal} onOpenChange={(open) => {
      if (!open) {
        closePasswordModal();
      }
    }}>
      <DialogContent className="max-w-md">
        <div
          onKeyDown={(e) => {
            if (e.key === 'Enter' && e.target !== e.currentTarget) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Lock className="h-5 w-5 text-somba-accent" />
              <span>Vérification de l'identité</span>
            </DialogTitle>
            <DialogDescription>
              Saisissez votre mot de passe pour confirmer votre identité avant d'envoyer la demande d'approbation.
            </DialogDescription>
          </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div>
            <label className="block text-sm font-medium text-somba-primary mb-2">
              Mot de passe
            </label>
            <Input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                // Effacer l'erreur quand l'utilisateur tape
                if (passwordError) {
                  setPasswordError('');
                }
              }}
              placeholder="Saisissez votre mot de passe"
              className={`w-full ${passwordError ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : ''}`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  handlePasswordVerification(e as any);
                }
              }}
              autoFocus
            />
            {passwordError && (
              <p className="text-red-600 text-sm mt-2 flex items-center">
                <AlertTriangle className="w-4 h-4 mr-1" />
                {passwordError}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end space-x-3">
          <Button
            variant="outline"
            onClick={closePasswordModal}
            className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
            type="button"
          >
            Annuler
          </Button>
          <button
            onClick={async (e) => {
              // Empêcher TOUS les comportements par défaut IMMÉDIATEMENT
              e.preventDefault();
              e.stopPropagation();
              e.nativeEvent.stopImmediatePropagation();
              
              // Appeler la fonction et attendre qu'elle se termine
              try {
                await handlePasswordVerification(e);
              } catch (err) {
                console.error('Erreur dans handlePasswordVerification:', err);
              }
              
              // S'assurer de retourner false pour éviter tout rechargement
              return false;
            }}
            disabled={isRequesting || !password.trim()}
            className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-somba-accent hover:bg-somba-accent/90 text-white h-10 px-4 py-2"
            type="button"
          >
            {isRequesting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Vérification...
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Confirmer
              </>
            )}
          </button>
        </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};

