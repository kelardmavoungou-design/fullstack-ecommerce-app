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
  TrendingUp,
  Users,
  Package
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

interface ShopHeroProps {
  shop: Shop;
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  isFollowing?: boolean;
  showActions?: boolean;
}

export function ShopHero({ 
  shop, 
  onViewProducts,
  onFollow,
  isFollowing = false,
  showActions = true
}: ShopHeroProps) {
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

  return (
    <div className="relative bg-gradient-to-r from-somba-primary to-somba-accent text-white overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"%3E%3Cg fill="none" fill-rule="evenodd"%3E%3Cg fill="%23ffffff" fill-opacity="0.1"%3E%3Ccircle cx="30" cy="30" r="2"/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]"></div>
      </div>

      <div className="relative container mx-auto px-4 py-16">
        <div className="flex flex-col lg:flex-row items-center space-y-8 lg:space-y-0 lg:space-x-12">
          {/* Logo et informations principales */}
          <div className="flex-shrink-0 text-center lg:text-left">
            <div className="w-32 h-32 rounded-2xl overflow-hidden border-4 border-white/20 shadow-2xl mx-auto lg:mx-0 mb-6">
              <ImageWithFallback
                src={shop.logo}
                alt={shop.name}
                className="w-full h-full object-cover"
              />
            </div>
            
            <div className="flex items-center justify-center lg:justify-start space-x-3 mb-4">
              <h1 className="text-4xl lg:text-5xl font-bold">{shop.name}</h1>
              <CertificationBadge isCertified={shop.is_certified || shop.isVerified} size="lg" />
            </div>
            
            <p className="text-xl opacity-90 mb-6 max-w-2xl">{shop.description}</p>
            
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm">
              <div className="flex items-center space-x-2">
                <Star className="h-5 w-5 text-yellow-400 fill-current" />
                <span className="font-medium">{shop.rating}</span>
                <span className="opacity-75">({shop.reviewsCount} avis)</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="h-5 w-5 text-white/80" />
                <span className="opacity-90">{shop.address}</span>
              </div>
              {shop.phone && (
                <div className="flex items-center space-x-2">
                  <Phone className="h-5 w-5 text-white/80" />
                  <span className="opacity-90">{shop.phone}</span>
                </div>
              )}
              {shop.openingHours && (
                <div className="flex items-center space-x-2">
                  <Clock className="h-5 w-5 text-white/80" />
                  <span className="opacity-90">{shop.openingHours}</span>
                </div>
              )}
            </div>
          </div>

          {/* Statistiques et actions */}
          <div className="flex-shrink-0 w-full lg:w-auto">
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-4 mb-8">
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardContent className="p-4 text-center">
                  <div className="text-3xl font-bold mb-1">{shop.stats.totalProducts}</div>
                  <div className="text-sm opacity-90 flex items-center justify-center">
                    <Package className="h-4 w-4 mr-1" />
                    Produits
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardContent className="p-4 text-center">
                  <div className="text-3xl font-bold mb-1">{shop.stats.totalSales}</div>
                  <div className="text-sm opacity-90 flex items-center justify-center">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    Ventes
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardContent className="p-4 text-center">
                  <div className="text-3xl font-bold mb-1">{shop.rating}</div>
                  <div className="text-sm opacity-90 flex items-center justify-center">
                    <Star className="h-4 w-4 mr-1" />
                    Note
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white/10 backdrop-blur-sm border-white/20 text-white">
                <CardContent className="p-4 text-center">
                  <div className="text-3xl font-bold mb-1">{shop.reviewsCount}</div>
                  <div className="text-sm opacity-90 flex items-center justify-center">
                    <Users className="h-4 w-4 mr-1" />
                    Avis
                  </div>
                </CardContent>
              </Card>
            </div>

            {showActions && (
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  size="lg"
                  className="bg-white text-somba-primary hover:bg-white/90 font-semibold"
                  onClick={handleViewProducts}
                >
                  <ShoppingBag className="h-5 w-5 mr-2" />
                  Voir les produits
                </Button>
                
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/30 text-white hover:bg-white/10"
                  onClick={handleFollow}
                >
                  <Heart className={`h-5 w-5 mr-2 ${isFollowing ? 'fill-current' : ''}`} />
                  {isFollowing ? 'Suivi' : 'Suivre'}
                </Button>
                
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/30 text-white hover:bg-white/10"
                  onClick={handleShare}
                >
                  <Share2 className="h-5 w-5 mr-2" />
                  Partager
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
