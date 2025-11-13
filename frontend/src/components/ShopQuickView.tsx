import React, { useState } from 'react';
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
  Award,
  TrendingUp,
  Users,
  Package,
  X
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { CertificationBadge } from './CertificationBadge';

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

interface ShopQuickViewProps {
  shop: Shop;
  isOpen: boolean;
  onClose: () => void;
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  isFollowing?: boolean;
  showActions?: boolean;
}

export function ShopQuickView({ 
  shop, 
  isOpen, 
  onClose,
  onViewProducts,
  onFollow,
  isFollowing = false,
  showActions = true
}: ShopQuickViewProps) {
  const navigate = useNavigate();

  const handleShopClick = () => {
    navigate(`/shop/${shop.id}`);
    onClose();
  };

  const handleViewProducts = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onViewProducts) {
      onViewProducts(shop.name);
    } else {
      navigate(`/shop/${shop.id}`);
    }
    onClose();
  };

  const handleFollow = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onFollow) {
      onFollow(shop.id);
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
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Overlay */}
        <div 
          className="fixed inset-0 bg-black/50 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-2xl font-bold text-somba-primary">Aperçu de la boutique</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Logo et informations principales */}
              <div className="flex-shrink-0 text-center lg:text-left">
                <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-somba-primary/20 shadow-lg mx-auto lg:mx-0 mb-4">
                  <ImageWithFallback
                    src={shop.logo}
                    alt={shop.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                <div className="flex items-center justify-center lg:justify-start space-x-3 mb-4">
                  <h3 className="text-2xl font-bold text-somba-primary">{shop.name}</h3>
                  <CertificationBadge isCertified={shop.is_certified || shop.isVerified} size="md" />
                </div>
                
                <p className="text-gray-600 mb-4 max-w-md">{shop.description}</p>
                
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 text-sm">
                  <div className="flex items-center space-x-2">
                    <Star className="h-4 w-4 text-yellow-400 fill-current" />
                    <span className="font-medium">{shop.rating}</span>
                    <span className="text-gray-500">({shop.reviewsCount} avis)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <MapPin className="h-4 w-4 text-somba-accent" />
                    <span className="text-gray-600">{shop.address}</span>
                  </div>
                  {shop.phone && (
                    <div className="flex items-center space-x-2">
                      <Phone className="h-4 w-4 text-somba-accent" />
                      <span className="text-gray-600">{shop.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Statistiques et actions */}
              <div className="flex-1">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  <Card className="text-center">
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-somba-primary mb-1">{shop.stats.totalProducts}</div>
                      <div className="text-sm text-gray-600 flex items-center justify-center">
                        <Package className="h-4 w-4 mr-1" />
                        Produits
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="text-center">
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-somba-primary mb-1">{shop.stats.totalSales}</div>
                      <div className="text-sm text-gray-600 flex items-center justify-center">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        Ventes
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="text-center">
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-somba-primary mb-1">{shop.rating}</div>
                      <div className="text-sm text-gray-600 flex items-center justify-center">
                        <Star className="h-4 w-4 mr-1" />
                        Note
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card className="text-center">
                    <CardContent className="p-4">
                      <div className="text-2xl font-bold text-somba-primary mb-1">{shop.reviewsCount}</div>
                      <div className="text-sm text-gray-600 flex items-center justify-center">
                        <Users className="h-4 w-4 mr-1" />
                        Avis
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {showActions && (
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      className="flex-1 bg-somba-accent hover:bg-somba-accent/90"
                      onClick={handleViewProducts}
                    >
                      <ShoppingBag className="h-4 w-4 mr-2" />
                      Voir les produits
                    </Button>
                    
                    <Button
                      variant="outline"
                      className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                      onClick={handleShopClick}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Voir la boutique
                    </Button>
                    
                    <Button
                      variant="outline"
                      className={`border-somba-primary hover:bg-somba-primary hover:text-white ${
                        isFollowing ? 'bg-somba-primary text-white' : 'text-somba-primary'
                      }`}
                      onClick={handleFollow}
                    >
                      <Heart className={`h-4 w-4 mr-2 ${isFollowing ? 'fill-current' : ''}`} />
                      {isFollowing ? 'Suivi' : 'Suivre'}
                    </Button>
                    
                    <Button
                      variant="outline"
                      className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                      onClick={handleShare}
                    >
                      <Share2 className="h-4 w-4 mr-2" />
                      Partager
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
