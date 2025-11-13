import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  MapPin,
  Phone,
  Clock,
  ShoppingBag,
  Eye,
  Heart,
  Share2,
  MessageCircle,
  Loader2
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader } from './ui/card';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { CertificationBadge } from './CertificationBadge';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';
import wishlistService from '../services/wishlistService';
import productService from '../services/productService';

interface Shop {
  id: number;
  name: string;
  description: string;
  logo: string;
  address: string;
  phone?: string;
  openingHours?: string;
  rating: number;
  reviewsCount: number;
  isVerified: boolean;
  is_certified?: boolean;
  isActive: boolean;
  stats: {
    totalProducts: number;
    totalSales: number;
    monthlyRevenue: number;
  };
  socialLinks?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    youtube?: string;
  };
}

interface ShopCardProps {
  shop: Shop;
  viewMode?: 'grid' | 'list';
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  isFollowing?: boolean;
  showActions?: boolean;
}

export function ShopCard({
  shop,
  viewMode = 'grid',
  onViewProducts,
  onFollow,
  isFollowing = false,
  showActions = true
}: ShopCardProps) {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  // Vérifier si l'utilisateur est un vendeur
  const isSeller = user?.role === 'seller';
  const canLike = isAuthenticated && !isSeller;

  const [isLiked, setIsLiked] = useState(isFollowing);
  const [likeLoading, setLikeLoading] = useState(false);

  // États pour les avis de boutique
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [shopRating, setShopRating] = useState(5);
  const [shopComment, setShopComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  // Vérifier le statut de like au montage du composant
  useEffect(() => {
    const checkLikeStatus = async () => {
      if (canLike) {
        try {
          const response = await wishlistService.isShopLiked(shop.id);
          if (response.success && response.data) {
            setIsLiked(response.data.isLiked);
          }
        } catch (error) {
          console.error('Error checking shop like status:', error);
        }
      }
    };

    checkLikeStatus();
  }, [canLike, shop.id]);

  const handleShopClick = () => {
    navigate(`/shop/${shop.id}`);
  };

  const handleViewProducts = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onViewProducts) {
      onViewProducts(shop.name);
    } else {
      navigate(`/shop/${shop.id}`);
    }
  };

  const handleFollow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onFollow) {
      onFollow(shop.id);
    }
  };

  const handleToggleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();

    if (!canLike) {
      if (isSeller) {
        toast.info("Mode vendeur", {
          description: "Vous êtes en mode vendeur. Utilisez un compte acheteur pour aimer les boutiques.",
          duration: 3000,
        });
      } else {
        toast.info("Connexion requise", {
          description: "Veuillez vous connecter pour aimer cette boutique",
          duration: 3000,
        });
      }
      return;
    }

    setLikeLoading(true);

    try {
      if (isLiked) {
        // Retirer le like
        const response = await wishlistService.removeShopLike(shop.id);
        if (response.success) {
          setIsLiked(false);
          toast.success("Like retiré", {
            description: `Vous n'aimez plus ${shop.name}`,
            duration: 2000,
          });
        } else {
          toast.error("Erreur", {
            description: response.error || "Impossible de retirer le like",
            duration: 3000,
          });
        }
      } else {
        // Ajouter le like
        const response = await wishlistService.addShopLike(shop.id);
        if (response.success) {
          setIsLiked(true);
          toast.success("Boutique aimée", {
            description: `Vous aimez maintenant ${shop.name}`,
            duration: 2000,
          });
        } else {
          toast.error("Erreur", {
            description: response.error || "Impossible d'aimer cette boutique",
            duration: 3000,
          });
        }
      }
    } catch (error) {
      console.error('Error toggling shop like:', error);
      toast.error("Erreur serveur", {
        description: "Problème lors de la mise à jour du like",
        duration: 4000,
      });
    } finally {
      setLikeLoading(false);
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (navigator.share) {
      navigator.share({
        title: shop.name,
        text: `Découvrez ${shop.name} sur SOMBA`,
        url: `${window.location.origin}/shop/${shop.id}`
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/shop/${shop.id}`);
      // Vous pourriez ajouter une notification toast ici
    }
  };

  const handleSubmitShopReview = async () => {
    if (!isAuthenticated) return;

    if (shopRating < 1 || shopRating > 5) {
      toast.error("Veuillez sélectionner une note valide");
      return;
    }

    if (!shopComment.trim()) {
      toast.error("Veuillez écrire un commentaire");
      return;
    }

    setSubmittingReview(true);
    try {
      const response = await productService.addShopReview(shop.id.toString(), {
        rating: shopRating,
        comment: shopComment.trim()
      });

      if (response.success) {
        toast.success("Avis de boutique ajouté avec succès", {
          description: "Merci pour votre retour !",
          duration: 3000,
        });

        // Reset form
        setShopRating(5);
        setShopComment("");
        setShowReviewDialog(false);
      } else {
        toast.error(response.error || "Erreur lors de l'ajout de l'avis");
      }
    } catch (error) {
      console.error('Error submitting shop review:', error);
      toast.error("Erreur lors de l'ajout de l'avis");
    } finally {
      setSubmittingReview(false);
    }
  };

  if (viewMode === 'list') {
    return (
      <Card 
        className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group"
        onClick={handleShopClick}
      >
        <div className="flex">
          <div className="w-48 flex-shrink-0">
            <div className="relative h-48 w-full">
              <ImageWithFallback
                src={shop.logo}
                alt={shop.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {shop.isVerified && (
                <Badge className="absolute top-2 right-2 bg-green-500 text-white">
                  Vérifié
                </Badge>
              )}
              {shop.isActive && (
                <Badge className="absolute top-2 left-2 bg-somba-accent text-white">
                  Ouvert
                </Badge>
              )}
            </div>
          </div>

          <div className="flex-1">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors text-xl">
                    {shop.name}
                  </h3>
                  <CertificationBadge isCertified={shop.is_certified || shop.isVerified} size="sm" />
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.floor(shop.rating || 0)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                  <span className="text-sm font-medium ml-1">{shop.rating}</span>
                  <span className="text-xs text-gray-500">({shop.reviewsCount})</span>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{shop.description}</p>
              
              {/* Statistiques de la boutique */}
              <div className="grid grid-cols-3 gap-2 text-center mb-3">
                <div className="bg-somba-light/50 rounded p-2">
                  <p className="text-xs text-gray-600">Produits</p>
                  <p className="font-semibold text-somba-primary">{shop.stats.totalProducts}</p>
                </div>
                <div className="bg-somba-light/50 rounded p-2">
                  <p className="text-xs text-gray-600">Ventes</p>
                  <p className="font-semibold text-somba-primary">{shop.stats.totalSales}</p>
                </div>
                <div className="bg-somba-light/50 rounded p-2">
                  <p className="text-xs text-gray-600">Note</p>
                  <p className="font-semibold text-somba-primary">{shop.rating}</p>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin className="h-4 w-4 text-somba-accent" />
                  <span className="line-clamp-1">{shop.address}</span>
                </div>
                {shop.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="h-4 w-4 text-somba-accent" />
                    <span>{shop.phone}</span>
                  </div>
                )}
                {shop.openingHours && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Clock className="h-4 w-4 text-somba-accent" />
                    <span>{shop.openingHours}</span>
                  </div>
                )}
              </div>

              {showActions && (
                <div className="flex gap-2">
                  <Button
                    className="flex-1 bg-somba-accent hover:bg-somba-accent/90"
                    onClick={handleViewProducts}
                  >
                    <ShoppingBag className="h-4 w-4 mr-2" />
                    Voir les produits
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleShare}
                    className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                  >
                    <Share2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isAuthenticated) {
                        toast.info("Connexion requise", {
                          description: "Veuillez vous connecter pour donner votre avis",
                          duration: 3000,
                        });
                        return;
                      }
                      setShowReviewDialog(true);
                    }}
                    className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </div>
        </div>
      </Card>
    );
  
    // Dialogue d'avis de boutique
    return (
      <>
        {viewMode === 'grid' ? (
          <Card
            className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group"
            onClick={handleShopClick}
          >
            <div className="relative h-48 w-full">
              <ImageWithFallback
                src={shop.logo}
                alt={shop.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              {shop.isVerified && (
                <Badge className="absolute top-2 right-2 bg-green-500 text-white">
                  Vérifié
                </Badge>
              )}
              {shop.isActive && (
                <Badge className="absolute top-2 left-2 bg-somba-accent text-white">
                  Ouvert
                </Badge>
              )}
            </div>
  
            <CardContent className="p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors line-clamp-1">
                    {shop.name}
                  </h3>
                  <CertificationBadge isCertified={shop.is_certified || shop.isVerified} size="sm" />
                </div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.floor(shop.rating || 0)
                          ? 'text-yellow-400 fill-current'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                  <span className="text-sm font-medium ml-1">{shop.rating}</span>
                </div>
              </div>
  
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{shop.description}</p>
  
              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <MapPin className="h-4 w-4 text-somba-accent" />
                  <span className="line-clamp-1">{shop.address}</span>
                </div>
                {shop.phone && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Phone className="h-4 w-4 text-somba-accent" />
                    <span className="line-clamp-1">{shop.phone}</span>
                  </div>
                )}
              </div>
  
              {/* Statistiques de la boutique */}
              <div className="grid grid-cols-3 gap-2 text-center mb-4">
                <div className="bg-somba-light/50 rounded p-2">
                  <p className="text-xs text-gray-600">Produits</p>
                  <p className="font-semibold text-somba-primary">{shop.stats.totalProducts}</p>
                </div>
                <div className="bg-somba-light/50 rounded p-2">
                  <p className="text-xs text-gray-600">Ventes</p>
                  <p className="font-semibold text-somba-primary">{shop.stats.totalSales}</p>
                </div>
                <div className="bg-somba-light/50 rounded p-2">
                  <p className="text-xs text-gray-600">Note</p>
                  <p className="font-semibold text-somba-primary">{shop.rating}</p>
                </div>
              </div>
  
              {showActions && (
                <div className="flex gap-2">
                  <Button
                    className="flex-1 bg-somba-accent hover:bg-somba-accent/90"
                    onClick={handleViewProducts}
                  >
                    <ShoppingBag className="h-4 w-4 mr-2" />
                    Voir les produits
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isAuthenticated) {
                        toast.info("Connexion requise", {
                          description: "Veuillez vous connecter pour donner votre avis",
                          duration: 3000,
                        });
                        return;
                      }
                      setShowReviewDialog(true);
                    }}
                    className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card
            className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group"
            onClick={handleShopClick}
          >
            <div className="flex">
              <div className="w-48 flex-shrink-0">
                <div className="relative h-48 w-full">
                  <ImageWithFallback
                    src={shop.logo}
                    alt={shop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {shop.isVerified && (
                    <Badge className="absolute top-2 right-2 bg-green-500 text-white">
                      Vérifié
                    </Badge>
                  )}
                  {shop.isActive && (
                    <Badge className="absolute top-2 left-2 bg-somba-accent text-white">
                      Ouvert
                    </Badge>
                  )}
                </div>
              </div>
  
              <div className="flex-1">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors text-xl">
                        {shop.name}
                      </h3>
                      <CertificationBadge isCertified={shop.is_certified || shop.isVerified} size="sm" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Star className="h-4 w-4 text-yellow-400 fill-current" />
                      <span className="text-sm font-medium">{shop.rating}</span>
                      <span className="text-xs text-gray-500">({shop.reviewsCount})</span>
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">{shop.description}</p>
  
                  {/* Statistiques de la boutique */}
                  <div className="grid grid-cols-3 gap-2 text-center mb-3">
                    <div className="bg-somba-light/50 rounded p-2">
                      <p className="text-xs text-gray-600">Produits</p>
                      <p className="font-semibold text-somba-primary">{shop.stats.totalProducts}</p>
                    </div>
                    <div className="bg-somba-light/50 rounded p-2">
                      <p className="text-xs text-gray-600">Ventes</p>
                      <p className="font-semibold text-somba-primary">{shop.stats.totalSales}</p>
                    </div>
                    <div className="bg-somba-light/50 rounded p-2">
                      <p className="text-xs text-gray-600">Note</p>
                      <p className="font-semibold text-somba-primary">{shop.rating}</p>
                    </div>
                  </div>
                </CardHeader>
  
                <CardContent className="pt-0">
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <MapPin className="h-4 w-4 text-somba-accent" />
                      <span className="line-clamp-1">{shop.address}</span>
                    </div>
                    {shop.phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-4 w-4 text-somba-accent" />
                        <span>{shop.phone}</span>
                      </div>
                    )}
                    {shop.openingHours && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="h-4 w-4 text-somba-accent" />
                        <span>{shop.openingHours}</span>
                      </div>
                    )}
                  </div>
  
                  {showActions && (
                    <div className="flex gap-2">
                      <Button
                        className="flex-1 bg-somba-accent hover:bg-somba-accent/90"
                        onClick={handleViewProducts}
                      >
                        <ShoppingBag className="h-4 w-4 mr-2" />
                        Voir les produits
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleShare}
                        className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                      >
                        <Share2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isAuthenticated) {
                            toast.info("Connexion requise", {
                              description: "Veuillez vous connecter pour donner votre avis",
                              duration: 3000,
                            });
                            return;
                          }
                          setShowReviewDialog(true);
                        }}
                        className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </div>
            </div>
          </Card>
        )}
  
        {/* Dialogue d'avis de boutique */}
        <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Donner votre avis sur {shop.name}</DialogTitle>
              <DialogDescription>
                Partagez votre expérience avec cette boutique en donnant une note et un commentaire
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Note (1-5 étoiles)
                </label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setShopRating(star)}
                      className="focus:outline-none"
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= shopRating
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Votre commentaire
                </label>
                <Textarea
                  placeholder="Partagez votre expérience avec cette boutique..."
                  value={shopComment}
                  onChange={(e) => setShopComment(e.target.value)}
                  rows={4}
                  className="resize-none"
                />
              </div>
              <div className="flex gap-2 justify-end">
                <Button
                  variant="outline"
                  onClick={() => setShowReviewDialog(false)}
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleSubmitShopReview}
                  disabled={submittingReview}
                  className="bg-somba-primary hover:bg-somba-primary/90"
                >
                  {submittingReview ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : null}
                  Publier l'avis
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Mode grille
  return (
    <Card 
      className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group"
      onClick={handleShopClick}
    >
      <div className="relative h-48 w-full">
        <ImageWithFallback
          src={shop.logo}
          alt={shop.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {shop.isVerified && (
          <Badge className="absolute top-2 right-2 bg-green-500 text-white">
            Vérifié
          </Badge>
        )}
        {shop.isActive && (
          <Badge className="absolute top-2 left-2 bg-somba-accent text-white">
            Ouvert
          </Badge>
        )}
      </div>

      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2">
            <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors line-clamp-1">
              {shop.name}
            </h3>
            <CertificationBadge isCertified={shop.is_certified || shop.isVerified} size="sm" />
          </div>
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 text-yellow-400 fill-current" />
            <span className="text-sm font-medium">{shop.rating}</span>
          </div>
        </div>
        
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">{shop.description}</p>
        
        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <MapPin className="h-4 w-4 text-somba-accent" />
            <span className="line-clamp-1">{shop.address}</span>
          </div>
          {shop.phone && (
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Phone className="h-4 w-4 text-somba-accent" />
              <span className="line-clamp-1">{shop.phone}</span>
            </div>
          )}
        </div>

        {/* Statistiques de la boutique */}
        <div className="grid grid-cols-3 gap-2 text-center mb-4">
          <div className="bg-somba-light/50 rounded p-2">
            <p className="text-xs text-gray-600">Produits</p>
            <p className="font-semibold text-somba-primary">{shop.stats.totalProducts}</p>
          </div>
          <div className="bg-somba-light/50 rounded p-2">
            <p className="text-xs text-gray-600">Ventes</p>
            <p className="font-semibold text-somba-primary">{shop.stats.totalSales}</p>
          </div>
          <div className="bg-somba-light/50 rounded p-2">
            <p className="text-xs text-gray-600">Note</p>
            <p className="font-semibold text-somba-primary">{shop.rating}</p>
          </div>
        </div>

        {showActions && (
          <div className="flex gap-2">
            <Button
              className="flex-1 bg-somba-accent hover:bg-somba-accent/90"
              onClick={handleViewProducts}
            >
              <ShoppingBag className="h-4 w-4 mr-2" />
              Voir les produits
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                if (!isAuthenticated) {
                  toast.info("Connexion requise", {
                    description: "Veuillez vous connecter pour donner votre avis",
                    duration: 3000,
                  });
                  return;
                }
                setShowReviewDialog(true);
              }}
              className="border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
            >
              <MessageCircle className="h-4 w-4" />
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
