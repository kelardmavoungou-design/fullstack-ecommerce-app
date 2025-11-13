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
  X,
  Plus,
  Minus
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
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

interface ShopComparisonProps {
  shops: Shop[];
  isOpen: boolean;
  onClose: () => void;
  onViewProducts?: (shopName: string) => void;
  onFollow?: (shopId: number) => void;
  following?: Set<number>;
  showActions?: boolean;
}

export function ShopComparison({ 
  shops, 
  isOpen, 
  onClose,
  onViewProducts,
  onFollow,
  following = new Set(),
  showActions = true
}: ShopComparisonProps) {
  const navigate = useNavigate();

  const handleShopClick = (shopId: number) => {
    navigate(`/shop/${shopId}`);
    onClose();
  };

  const handleViewProducts = (e: React.MouseEvent, shopName: string) => {
    e.stopPropagation();
    if (onViewProducts) {
      onViewProducts(shopName);
    } else {
      navigate(`/shop/${shopId}`);
    }
    onClose();
  };

  const handleFollow = (e: React.MouseEvent, shopId: number) => {
    e.stopPropagation();
    if (onFollow) {
      onFollow(shopId);
    }
  };

  const handleShare = (e: React.MouseEvent, shopId: number, shopName: string) => {
    e.stopPropagation();
    if (navigator.share) {
      navigator.share({
        title: shopName,
        text: `Découvrez ${shopName} sur SOMBA`,
        url: `${window.location.origin}/shop/${shopId}`
      });
    } else {
      navigator.clipboard.writeText(`${window.location.origin}/shop/${shopId}`);
    }
  };

  if (!isOpen || shops.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Overlay */}
        <div 
          className="fixed inset-0 bg-black/50 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-6xl bg-white rounded-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <h2 className="text-2xl font-bold text-somba-primary">
              Comparaison des boutiques ({shops.length})
            </h2>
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
            <div className="overflow-x-auto">
              <div className="min-w-full">
                {/* Header des colonnes */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {shops.map((shop) => (
                    <div key={shop.id} className="text-center">
                      <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-somba-primary/20 shadow-lg mx-auto mb-3">
                        <ImageWithFallback
                          src={shop.logo}
                          alt={shop.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <h3 className="font-bold text-somba-primary mb-1">{shop.name}</h3>
                      {shop.isVerified && (
                        <Badge className="bg-green-500 text-white text-xs">
                          <Award className="h-3 w-3 mr-1" />
                          Vérifié
                        </Badge>
                      )}
                    </div>
                  ))}
                </div>

                {/* Comparaison des statistiques */}
                <div className="space-y-4">
                  {/* Produits */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="font-semibold text-gray-700 flex items-center">
                      <Package className="h-4 w-4 mr-2 text-somba-accent" />
                      Produits
                    </div>
                    {shops.map((shop) => (
                      <div key={shop.id} className="text-center">
                        <div className="text-2xl font-bold text-somba-primary">{shop.stats.totalProducts}</div>
                      </div>
                    ))}
                  </div>

                  {/* Ventes */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="font-semibold text-gray-700 flex items-center">
                      <TrendingUp className="h-4 w-4 mr-2 text-somba-accent" />
                      Ventes
                    </div>
                    {shops.map((shop) => (
                      <div key={shop.id} className="text-center">
                        <div className="text-2xl font-bold text-somba-primary">{shop.stats.totalSales}</div>
                      </div>
                    ))}
                  </div>

                  {/* Note */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="font-semibold text-gray-700 flex items-center">
                      <Star className="h-4 w-4 mr-2 text-somba-accent" />
                      Note
                    </div>
                    {shops.map((shop) => (
                      <div key={shop.id} className="text-center">
                        <div className="flex items-center justify-center space-x-1">
                          <Star className="h-4 w-4 text-yellow-400 fill-current" />
                          <span className="text-xl font-bold text-somba-primary">{shop.rating}</span>
                        </div>
                        <div className="text-sm text-gray-500">({shop.reviewsCount} avis)</div>
                      </div>
                    ))}
                  </div>

                  {/* Adresse */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="font-semibold text-gray-700 flex items-center">
                      <MapPin className="h-4 w-4 mr-2 text-somba-accent" />
                      Adresse
                    </div>
                    {shops.map((shop) => (
                      <div key={shop.id} className="text-center">
                        <div className="text-sm text-gray-600">{shop.address}</div>
                      </div>
                    ))}
                  </div>

                  {/* Téléphone */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="font-semibold text-gray-700 flex items-center">
                      <Phone className="h-4 w-4 mr-2 text-somba-accent" />
                      Téléphone
                    </div>
                    {shops.map((shop) => (
                      <div key={shop.id} className="text-center">
                        <div className="text-sm text-gray-600">{shop.phone || 'Non disponible'}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Actions */}
                {showActions && (
                  <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {shops.map((shop) => (
                      <div key={shop.id} className="space-y-2">
                        <Button
                          className="w-full bg-somba-accent hover:bg-somba-accent/90"
                          onClick={() => handleShopClick(shop.id)}
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Voir la boutique
                        </Button>
                        
                        <Button
                          variant="outline"
                          className="w-full border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                          onClick={(e) => handleViewProducts(e, shop.name)}
                        >
                          <ShoppingBag className="h-4 w-4 mr-2" />
                          Voir les produits
                        </Button>
                        
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className={`flex-1 border-somba-primary hover:bg-somba-primary hover:text-white ${
                              following.has(shop.id) ? 'bg-somba-primary text-white' : 'text-somba-primary'
                            }`}
                            onClick={(e) => handleFollow(e, shop.id)}
                          >
                            <Heart className={`h-4 w-4 ${following.has(shop.id) ? 'fill-current' : ''}`} />
                          </Button>
                          
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                            onClick={(e) => handleShare(e, shop.id, shop.name)}
                          >
                            <Share2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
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
