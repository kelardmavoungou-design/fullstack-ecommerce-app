import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Star,
  ShoppingBag,
  ArrowRight,
  Heart,
  Share2
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { getImageUrl } from '../services/api';
import { useShops } from '../contexts/ShopsContext';
import { CertificationBadge } from './CertificationBadge';

interface FeaturedShopsProps {
  limit?: number;
  showViewAll?: boolean;
  onViewAll?: () => void;
}

export function FeaturedShops({
  limit = 6,
  showViewAll = true,
  onViewAll
}: FeaturedShopsProps) {
  const navigate = useNavigate();
  const { shops, loading } = useShops();
  const [following, setFollowing] = useState<Set<number>>(new Set());

  const handleShopClick = (shopId: number) => {
    navigate(`/shop/${shopId}`);
  };

  const handleViewProducts = (e: React.MouseEvent, shopName: string) => {
    e.stopPropagation();
    // Trouver l'ID de la boutique par son nom
    const shop = shops.find(s => s.name === shopName);
    if (shop) {
      navigate(`/shop/${shop.id}`);
    }
  };

  const handleFollow = (e: React.MouseEvent, shopId: number) => {
    e.stopPropagation();
    setFollowing(prev => {
      const newSet = new Set(prev);
      if (newSet.has(shopId)) {
        newSet.delete(shopId);
      } else {
        newSet.add(shopId);
      }
      return newSet;
    });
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
      // Vous pourriez ajouter une notification toast ici
    }
  };

  if (loading) {
    return (
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-somba-primary mb-4">Boutiques Partenaires</h2>
            <p className="text-gray-600">Découvrez nos boutiques partenaires de confiance</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, index) => (
              <Card key={index} className="overflow-hidden">
                <div className="animate-pulse">
                  <div className="h-48 bg-gray-200"></div>
                  <CardContent className="p-4">
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const displayedShops = shops.slice(0, limit);

  return (
    <section className="py-12 bg-white">
      <div className="container mx-auto px-4">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-somba-primary mb-4">Boutiques Partenaires</h2>
          <p className="text-gray-600">Découvrez nos boutiques partenaires de confiance</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {displayedShops.map((shop) => (
            <Card 
              key={shop.id}
              className="overflow-hidden hover:shadow-lg transition-shadow duration-300 border-somba-primary/10 cursor-pointer group"
              onClick={() => handleShopClick(shop.id)}
            >
              <div className="relative h-48 w-full">
                <ImageWithFallback
                  src={getImageUrl(shop.logo) || ''}
                  alt={shop.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {shop.is_active && (
                  <Badge className="absolute top-2 right-2 bg-green-500 text-white">
                    Vérifié
                  </Badge>
                )}
                <div className="absolute top-2 left-2 flex gap-1">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-8 w-8 p-0 bg-white/90 hover:bg-white"
                    onClick={(e) => handleShare(e, shop.id, shop.name)}
                  >
                    <Share2 className="h-4 w-4 text-gray-600" />
                  </Button>
                </div>
              </div>

              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-somba-primary group-hover:text-somba-accent transition-colors line-clamp-1">
                      {shop.name}
                    </h3>
                    <CertificationBadge isCertified={shop.is_certified || false} size="sm" />
                  </div>
                  <div className="flex items-center gap-1">
                    {shop.rating !== undefined && shop.rating !== null ? (
                      <>
                        <Star className="h-4 w-4 text-yellow-400 fill-current" />
                        <span className="text-sm font-medium">{shop.rating.toFixed(1)}</span>
                      </>
                    ) : (
                      <span className="text-xs text-gray-500 italic">Pas encore noté</span>
                    )}
                  </div>
                </div>
                
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{shop.description}</p>
                
                {/* <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin className="h-4 w-4 text-somba-accent" />
                    <span className="line-clamp-1">{shop.address}</span>
                  </div>
                  {shop.phone && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <span className="line-clamp-1">{shop.phone}</span>
                    </div>
                  )}
                </div> */}

                {/* Statistiques de la boutique */}
                <div className="grid grid-cols-3 gap-2 text-center mb-4">
                  <div className="bg-somba-light/50 rounded p-2">
                    <p className="text-xs text-gray-600">Produits</p>
                    <p className="font-semibold text-somba-primary">{shop.product_count || 0}</p>
                  </div>
                  <div className="bg-somba-light/50 rounded p-2">
                    <p className="text-xs text-gray-600">Ventes</p>
                    <p className="font-semibold text-somba-primary">{shop.order_count || 0}</p>
                  </div>
                  <div className="bg-somba-light/50 rounded p-2">
                    <p className="text-xs text-gray-600">Note</p>
                    <p className="font-semibold text-somba-primary">
                      {shop.rating !== undefined && shop.rating !== null ? shop.rating.toFixed(1) : '0.0'}
                    </p>
                  </div>
                </div>

                <Button
                  className="w-full bg-somba-accent hover:bg-somba-accent/90"
                  onClick={(e) => handleViewProducts(e, shop.name)}
                >
                  <ShoppingBag className="h-4 w-4 mr-2" />
                  Voir les produits
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {showViewAll && (
          <div className="text-center">
            <Button 
              className="bg-somba-accent hover:bg-somba-primary text-white"
              onClick={onViewAll || (() => navigate('/stores'))}
            >
              Voir toutes les boutiques
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
