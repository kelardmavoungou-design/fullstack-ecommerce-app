import React, { useState } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Star, MapPin, CreditCard, Plus, Heart } from 'lucide-react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { useCart } from './CartContext';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';
import { CertificationBadge } from './CertificationBadge';
import wishlistService from '../services/wishlistService';

interface Product {
  id: number;
  name: string;
  price: string | number;
  originalPrice?: string | number;
  promotionalPrice?: string | number;
  image: string;
  boutique: string;
  shop_is_certified?: boolean;
  isOnSale?: boolean;
  category: string;
  description?: string;
  rating?: number;
  reviews?: number;
  inStock?: boolean;
  sizes?: string[];
  colors?: string[];
  specifications?: { [key: string]: string };
  images?: string[];
  stock?: number;
  variants?: any;
}

interface ProductCardProps {
  product: Product;
  onProductClick?: (product: Product) => void;
  onNavigateToCheckout?: () => void;
  onNavigateToLogin?: () => void;
}

export function ProductCard({ product, onProductClick, onNavigateToCheckout, onNavigateToLogin }: ProductCardProps) {
  const { addToCart } = useCart();
  const { isAuthenticated, user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [wishlistLoading, setWishlistLoading] = useState(false);

  // Vérifier si l'utilisateur est un vendeur
  const isSeller = user?.role === 'seller';
  const canPurchase = isAuthenticated && !isSeller;

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Empêche le clic sur la carte

    // Vérifier si l'utilisateur peut acheter
    if (!canPurchase) {
      if (isSeller) {
        toast.info("Mode vendeur", {
          description: "Vous êtes en mode vendeur. Utilisez un compte acheteur pour faire des achats.",
          duration: 3000,
        });
      } else {
        toast.info("Connexion requise", {
          description: "Veuillez vous connecter pour ajouter au panier",
          duration: 3000,
        });
      }
      return;
    }

    setIsLoading(true);

    // Simulation d'un délai pour l'animation
    await new Promise(resolve => setTimeout(resolve, 300));

    // Ajouter au panier - le CartContext gère automatiquement l'incrémentation si le produit existe déjà
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      boutique: product.boutique,
      quantity: 1,
      stock: product.stock || 0
    });

    // Le toast est géré par le CartContext

    setIsLoading(false);
  };

  const handleBuyNow = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Empêche le clic sur la carte

    // Vérifier si l'utilisateur peut acheter
    if (!canPurchase) {
      if (isSeller) {
        toast.info("Mode vendeur", {
          description: "Vous êtes en mode vendeur. Utilisez un compte acheteur pour faire des achats.",
          duration: 3000,
        });
      } else {
        toast.info("Connexion requise", {
          description: "Veuillez vous connecter pour effectuer un achat",
          duration: 3000,
        });

        // Rediriger vers la page de connexion après un délai
        setTimeout(() => {
          if (onNavigateToLogin) {
            onNavigateToLogin();
          }
        }, 500);
      }
      return;
    }

    // D'abord ajouter au panier
    await handleAddToCart(e);

    // Toast de redirection
    toast.success("Redirection vers le checkout", {
      description: `Achat de ${product.name}`,
      duration: 1500,
    });

    // Naviguer vers checkout après un délai
    setTimeout(() => {
      if (onNavigateToCheckout) {
        onNavigateToCheckout();
      }
    }, 500);
  };

  const handleToggleWishlist = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Empêche le clic sur la carte

    if (!isAuthenticated) {
      toast.info("Connexion requise", {
        description: "Veuillez vous connecter pour ajouter aux favoris",
        duration: 3000,
      });
      return;
    }

    if (isSeller) {
      toast.info("Mode vendeur", {
        description: "Vous êtes en mode vendeur. Utilisez un compte acheteur pour gérer vos favoris.",
        duration: 3000,
      });
      return;
    }

    setWishlistLoading(true);

    try {
      if (isWishlisted) {
        // Retirer des favoris
        const response = await wishlistService.removeFromWishlist(product.id);
        if (response.success) {
          setIsWishlisted(false);
          toast.success("Retiré des favoris", {
            description: `${product.name} a été retiré de vos favoris`,
            duration: 2000,
          });
        } else {
          toast.error("Erreur", {
            description: "Impossible de retirer des favoris",
            duration: 3000,
          });
        }
      } else {
        // Ajouter aux favoris
        const response = await wishlistService.addToWishlist(product.id);
        if (response.success) {
          setIsWishlisted(true);
          toast.success("Ajouté aux favoris", {
            description: `${product.name} a été ajouté à vos favoris`,
            duration: 2000,
          });
        } else {
          toast.error("Erreur", {
            description: "Impossible d'ajouter aux favoris",
            duration: 3000,
          });
        }
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error);
      toast.error("Erreur serveur", {
        description: "Problème lors de la mise à jour des favoris",
        duration: 4000,
      });
    } finally {
      setWishlistLoading(false);
    }
  };

  const handleCardClick = () => {
    console.log('🖱️ ProductCard clicked:', {
      id: product.id,
      name: product.name,
      boutique: product.boutique,
      category: product.category
    });

    if (onProductClick) {
      console.log('✅ onProductClick handler found, calling it...');
      onProductClick(product);
    } else {
      console.warn('❌ onProductClick not provided to ProductCard');
    }
  };

  return (
    <Card
      className="group hover:shadow-xl transition-all duration-300 overflow-hidden border-somba-primary/10"
    >
      <div className="relative">
        <div
          className="cursor-pointer"
          onClick={handleCardClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleCardClick();
            }
          }}
          aria-label={`Voir les détails du produit ${product.name}`}
        >
          <ImageWithFallback
            src={product.image}
            alt={product.name}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
        {product.isOnSale && (
          <Badge className="absolute top-2 left-2 bg-red-500 text-white">
            Promo
          </Badge>
        )}
        
        {/* Boutons flottants - Seulement pour les acheteurs */}
        {canPurchase && (
          <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-all duration-300">
            <Button
              onClick={handleToggleWishlist}
              disabled={wishlistLoading}
              className={`p-2 shadow-lg ${isWishlisted ? 'bg-red-500 hover:bg-red-600' : 'bg-white/90 hover:bg-white'} text-${isWishlisted ? 'white' : 'gray-700'} border border-gray-300`}
              title={isWishlisted ? "Retirer des favoris" : "Ajouter aux favoris"}
            >
              {wishlistLoading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
              )}
            </Button>
            <Button
              onClick={handleAddToCart}
              disabled={isLoading}
              className="bg-somba-primary hover:bg-somba-primary/90 text-white p-2 shadow-lg"
              title="Ajouter au panier"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
            </Button>
            <Button
              onClick={handleBuyNow}
              disabled={isLoading}
              className="bg-somba-accent hover:bg-somba-accent/90 text-white p-2 shadow-lg"
              title="Acheter maintenant"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
            </Button>
          </div>
        )}

        {/* Badge pour les vendeurs */}
        {isSeller && (
          <div className="absolute top-2 right-2">
            <Badge className="bg-blue-500 text-white text-xs">
              Mode Vendeur
            </Badge>
          </div>
        )}
      </div>
      
      <CardContent className="p-4">
        <div className="flex items-center gap-2 mb-2">
          {product.rating !== undefined && product.rating !== null && product.rating > 0 ? (
            <>
              <div className="flex text-yellow-400">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < Math.floor(typeof product.rating === 'number' ? product.rating : (parseFloat(product.rating || '0') || 0))
                        ? 'fill-current'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-600 font-medium">{typeof product.rating === 'number' ? product.rating.toFixed(1) : (parseFloat(product.rating || '0') || 0).toFixed(1)}</span>
              <span className="text-xs text-gray-500">({product.reviews || 0})</span>
            </>
          ) : (
            <span className="text-xs text-gray-500 italic">Pas encore noté</span>
          )}
        </div>
        
        <h3 className="font-semibold mb-2 text-somba-primary group-hover:text-somba-accent transition-colors line-clamp-2">
          {product.name}
        </h3>
        
        <div className="flex items-center gap-2 mb-2">
          <MapPin className="h-3 w-3 text-gray-400" />
          <div className="flex items-center gap-1">
            <span className="text-xs text-gray-500">{product.boutique}</span>
            <CertificationBadge isCertified={product.shop_is_certified} size="sm" />
          </div>
        </div>
        
        <div className="space-y-3">
          <div>
            {(() => {
              // PRIORITÉ 1: Lire depuis product.promotionalPrice (champ direct)
              if (product.promotionalPrice) {
                const promoNum = parseFloat(String(product.promotionalPrice).replace(/[^\d.,]/g, '').replace(',', '.'));
                const normalNum = parseFloat(String(product.price).replace(/[^\d.,]/g, '').replace(',', '.'));
                
                if (!isNaN(promoNum) && promoNum > 0 && !isNaN(normalNum) && normalNum > 0 && promoNum < normalNum) {
                  return (
                    <>
                      <div className="flex items-center gap-2">
                        <div className="font-bold text-red-600">{product.promotionalPrice}</div>
                        <Badge className="bg-red-500 text-white text-xs px-1.5 py-0.5">
                          PROMO
                        </Badge>
                      </div>
                      <div className="text-xs text-gray-500 line-through">{product.originalPrice || product.price}</div>
                    </>
                  );
                }
              }

              // PRIORITÉ 2: Fallback sur variants.promotionalPrice (compatibilité)
              if (product.variants && typeof product.variants === 'object') {
                const variants = typeof product.variants === 'string' ? JSON.parse(product.variants) : product.variants;
                if (variants.promotionalPrice) {
                  const promoNum = parseFloat(String(variants.promotionalPrice).replace(/[^\d.,]/g, '').replace(',', '.'));
                  const normalNum = parseFloat(String(product.price).replace(/[^\d.,]/g, '').replace(',', '.'));
                  
                  if (!isNaN(promoNum) && promoNum > 0 && !isNaN(normalNum) && normalNum > 0 && promoNum < normalNum) {
                    const promoPriceFormatted = typeof variants.promotionalPrice === 'number' 
                      ? variants.promotionalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                      : variants.promotionalPrice;
                    const originalPriceFormatted = variants.originalPrice 
                      ? (typeof variants.originalPrice === 'number'
                          ? variants.originalPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' })
                          : variants.originalPrice)
                      : product.price;
                    
                    return (
                      <>
                        <div className="flex items-center gap-2">
                          <div className="font-bold text-red-600">{promoPriceFormatted}</div>
                          <Badge className="bg-red-500 text-white text-xs px-1.5 py-0.5">
                            PROMO
                          </Badge>
                        </div>
                        <div className="text-xs text-gray-500 line-through">{originalPriceFormatted}</div>
                      </>
                    );
                  }
                }
              }

              // Pas de promotion - afficher le prix normal
              return (
                <>
                  <div className="font-bold text-somba-accent">{product.price}</div>
                  {product.originalPrice && (
                    <div className="text-xs text-gray-500 line-through">{product.originalPrice}</div>
                  )}
                </>
              );
            })()}
          </div>
          
          {/* Boutons d'action - Seulement pour les acheteurs */}
          {canPurchase ? (
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleAddToCart}
                disabled={isLoading}
                variant="outline"
                className="flex-1 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white transition-all duration-300"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1" />
                ) : (
                  <Plus className="h-3 w-3 mr-1" />
                )}
                Panier
              </Button>
              <Button
                size="sm"
                onClick={handleBuyNow}
                disabled={isLoading}
                className="flex-1 bg-somba-accent hover:bg-somba-accent/90 text-white transition-all duration-300"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-1" />
                ) : null}
                Acheter
              </Button>
            </div>
          ) : (
            /* Message pour les vendeurs */
            <div className="text-center py-2">
              <p className="text-xs text-gray-500">
                {isSeller ? "Mode vendeur - Exploration uniquement" : "Connectez-vous pour acheter"}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}