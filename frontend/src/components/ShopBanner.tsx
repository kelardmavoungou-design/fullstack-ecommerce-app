import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Star, 
  MapPin, 
  Phone, 
  Clock, 
  ShoppingBag, 
  ArrowRight,
  Eye,
  Heart,
  Share2,
  Award,
  TrendingUp
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { ImageWithFallback } from './figma/ImageWithFallback';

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

interface ShopBannerProps {
  shop: Shop;
  variant?: 'default' | 'featured' | 'compact';
  showActions?: boolean;
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  isFollowing?: boolean;
}

export function ShopBanner({ 
  shop, 
  variant = 'default',
  showActions = true,
  onViewProducts,
  onFollow,
  isFollowing = false
}: ShopBannerProps) {
  const navigate = useNavigate();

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

  if (variant === 'compact') {
    return (
      <Card 
        className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group"
        onClick={handleShopClick}
      >
        <div className="flex items-center p-4">
          <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 mr-4">
            <ImageWithFallback
              src={shop.logo}
              alt={shop.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors truncate">
                {shop.name}
              </h3>
              {shop.isVerified && (
                <Badge className="bg-green-500 text-white text-xs">
                  Vérifié
                </Badge>
              )}
            </div>
            <p className="text-sm text-gray-600 line-clamp-1">{shop.description}</p>
            <div className="flex items-center space-x-4 text-xs text-gray-500 mt-1">
              <div className="flex items-center space-x-1">
                <Star className="h-3 w-3 text-yellow-500 fill-current" />
                <span>{shop.rating}</span>
              </div>
              <span>{shop.stats.totalProducts} produits</span>
              <span>{shop.stats.totalSales} ventes</span>
            </div>
          </div>
          <Button
            size="sm"
            className="bg-somba-accent hover:bg-somba-accent/90"
            onClick={handleViewProducts}
          >
            <ShoppingBag className="h-4 w-4 mr-2" />
            Voir
          </Button>
        </div>
      </Card>
    );
  }

  if (variant === 'featured') {
    return (
      <Card 
        className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group relative"
        onClick={handleShopClick}
      >
        <div className="absolute top-4 left-4 z-10">
          <Badge className="bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold">
            <Award className="h-3 w-3 mr-1" />
            Boutique vedette
          </Badge>
        </div>
        
        <div className="relative h-64 w-full">
          <ImageWithFallback
            src={shop.logo}
            alt={shop.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <h3 className="text-2xl font-bold mb-2">{shop.name}</h3>
            <p className="text-sm opacity-90 line-clamp-2">{shop.description}</p>
            <div className="flex items-center space-x-4 mt-2 text-sm">
              <div className="flex items-center space-x-1">
                <Star className="h-4 w-4 text-yellow-400 fill-current" />
                <span>{shop.rating}</span>
                <span className="opacity-75">({shop.reviewsCount})</span>
              </div>
              <span className="opacity-75">{shop.stats.totalProducts} produits</span>
            </div>
          </div>
        </div>

        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <MapPin className="h-4 w-4 text-somba-accent" />
              <span className="line-clamp-1">{shop.address}</span>
            </div>
            {showActions && (
              <div className="flex items-center space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleFollow}
                  className={`border-somba-primary hover:bg-somba-primary hover:text-white ${
                    isFollowing ? 'bg-somba-primary text-white' : 'text-somba-primary'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFollowing ? 'fill-current' : ''}`} />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleShare}
                  className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                >
                  <Share2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Variant par défaut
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
        <div className="absolute top-2 right-2 flex gap-1">
          {showActions && (
            <>
              <Button
                size="sm"
                variant="secondary"
                className="h-8 w-8 p-0 bg-white/90 hover:bg-white"
                onClick={handleFollow}
              >
                <Heart className={`h-4 w-4 ${isFollowing ? 'fill-current text-red-500' : 'text-gray-600'}`} />
              </Button>
              <Button
                size="sm"
                variant="secondary"
                className="h-8 w-8 p-0 bg-white/90 hover:bg-white"
                onClick={handleShare}
              >
                <Share2 className="h-4 w-4 text-gray-600" />
              </Button>
            </>
          )}
        </div>
      </div>

      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors line-clamp-1">
            {shop.name}
          </h3>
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
          <Button
            className="w-full bg-somba-accent hover:bg-somba-accent/90"
            onClick={handleViewProducts}
          >
            <ShoppingBag className="h-4 w-4 mr-2" />
            Voir les produits
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
