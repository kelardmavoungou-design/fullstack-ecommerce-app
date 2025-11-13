import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Star, Package, Store, Eye, X } from 'lucide-react';
import { ImageWithFallback } from "./figma/ImageWithFallback";
import { getImageUrl } from '../services/api';

interface ProductViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: any;
}

export function ProductViewModal({ isOpen, onClose, product }: ProductViewModalProps) {
  if (!product) return null;

  // Supporte à la fois [{ color, image }] et ["img1.jpg", ...]
  const colorImageVariants = (() => {
    let variants = [];
    if (product.images) {
      try {
        const parsed = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
        if (Array.isArray(parsed) && parsed.length > 0) {
          if (parsed[0].color && parsed[0].image) {
            // Nouveau format [{ color, image }]
            variants = parsed;
          } else if (typeof parsed[0] === 'string') {
            // Ancien format ["img1.jpg", ...]
            variants = parsed.map((img, idx) => ({ color: `Couleur ${idx + 1}`, image: img }));
          }
        }
      } catch {
        // fallback: do nothing
      }
    }
    return variants;
  })();

  // Pour la galerie principale, on prend l'image de la couleur sélectionnée ou toutes les images disponibles
  const productImages = colorImageVariants.length > 0
    ? colorImageVariants.map(variant => getImageUrl(variant.image)).filter(Boolean)
    : (() => {
        // Récupérer toutes les images disponibles (principale + supplémentaires)
        let allImages = [];

        // Image principale
        if (product.image) {
          allImages.push(getImageUrl(product.image));
        }

        // Images supplémentaires depuis le champ additionalImages
        if (product.additionalImages && Array.isArray(product.additionalImages)) {
          product.additionalImages.forEach((img: any) => {
            if (img && typeof img === 'string' && !allImages.includes(getImageUrl(img))) {
              allImages.push(getImageUrl(img));
            }
          });
        }

        // Images supplémentaires depuis le champ images (ancien format)
        if (product.images) {
          try {
            const parsedImages = typeof product.images === 'string' ? JSON.parse(product.images) : product.images;
            if (Array.isArray(parsedImages)) {
              parsedImages.forEach(img => {
                if (img && typeof img === 'string' && !allImages.includes(getImageUrl(img))) {
                  allImages.push(getImageUrl(img));
                }
              });
            }
          } catch (e) {
            console.error('Erreur parsing images:', e);
          }
        }

        return allImages.length > 0 ? allImages : [];
      })();

  // Fonction pour obtenir la couleur CSS d'un nom de couleur
  const getColorValue = (colorName: string): string => {
    const colorMap: { [key: string]: string } = {
      'Rouge': '#dc2626',
      'Bleu': '#2563eb',
      'Noir': '#000000',
      'Blanc': '#ffffff',
      'Vert': '#16a34a',
      'Gris': '#6b7280',
      'Jaune': '#eab308',
      'Rose': '#ec4899',
      'Violet': '#9333ea',
      'Orange': '#ea580c',
      'Marron': '#92400e',
      'Beige': '#d4a574'
    };
    return colorMap[colorName] || '#6b7280'; // Gris par défaut
  };

  // Pour la sélection de variantes de couleur
  const additionalProductImages = colorImageVariants.length > 0
    ? colorImageVariants.map((variant, idx) => ({
        id: `color-variant-${idx}`,
        src: getImageUrl(variant.image),
        color: variant.color,
        colorValue: getColorValue(variant.color)
      })).filter(item => item.src)
    : [];

  // Fonction utilitaire pour formater le prix
  const formatPrice = (price: any): string => {
    if (price === undefined || price === null) return 'Prix non disponible';
    const numPrice = typeof price === 'string' ? parseFloat(price) : price;
    if (isNaN(numPrice)) return 'Prix non disponible';
    return numPrice.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Détails du produit
          </DialogTitle>
          <DialogDescription>
            Consultation des informations du produit {product.name}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informations principales */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Images */}
            <div className="space-y-4">
              {productImages.length > 0 ? (
                <div className="aspect-square bg-gray-100 border border-gray-200 rounded-lg overflow-hidden">
                  <ImageWithFallback
                    src={productImages[0]}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="aspect-square bg-gray-100 border border-gray-200 rounded-lg flex items-center justify-center">
                  <Package className="h-12 w-12 text-gray-400" />
                </div>
              )}

              {/* Miniatures */}
              {productImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto">
                  {productImages.filter((img): img is string => img !== undefined).slice(0, 4).map((imageSrc: string, index: number) => (
                    <div key={index} className="flex-shrink-0 w-16 h-16 border-2 border-gray-200 rounded overflow-hidden">
                      <ImageWithFallback
                        src={imageSrc}
                        alt={`${product.name} - Image ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Variantes couleur */}
              {additionalProductImages.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Variantes couleur disponibles</h4>
                  <div className="flex gap-2 flex-wrap">
                    {additionalProductImages.slice(0, 6).map((variant) => (
                      <div key={variant.id} className="flex items-center gap-2 p-2 border border-gray-200 rounded">
                        <div
                          className="w-4 h-4 rounded-full border border-gray-300"
                          style={{ backgroundColor: variant.colorValue }}
                        ></div>
                        <span className="text-sm">{variant.color}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Informations */}
            <div className="space-y-4">
              <div>
                <div className="text-sm text-blue-600 font-medium mb-1">{product.category}</div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">{product.name}</h2>

                <div className="flex items-center gap-3 mb-4">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < Math.floor(product.rating || 0)
                            ? 'text-yellow-400 fill-current'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-600">
                    {(product.rating || 0).toFixed(1)} ({product.reviews_count || 0} avis)
                  </span>
                </div>

                <div className="text-2xl font-bold text-gray-900 mb-4">
                  {formatPrice(product.price)}
                </div>

                <div className="flex items-center gap-2 mb-4">
                  <Badge className={product.inStock !== false ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                    {product.inStock !== false ? 'En stock' : 'Rupture de stock'}
                  </Badge>
                  {product.stock && (
                    <span className="text-sm text-gray-600">({product.stock} unités)</span>
                  )}
                </div>
              </div>

              {/* Boutique */}
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <Store className="h-5 w-5 text-gray-600" />
                <div>
                  <div className="font-medium text-gray-900">{product.boutique || product.shop_name}</div>
                  <div className="text-sm text-gray-600">Boutique vendeur</div>
                </div>
              </div>
            </div>
          </div>

          {/* Onglets d'information */}
          <Tabs defaultValue="description" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="specifications">Caractéristiques</TabsTrigger>
              <TabsTrigger value="details">Détails</TabsTrigger>
            </TabsList>

            <TabsContent value="description" className="mt-4">
              <Card>
                <CardContent className="p-4">
                  <div className="prose max-w-none">
                    <p className="text-gray-700 whitespace-pre-line">
                      {product.description || 'Aucune description disponible.'}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="specifications" className="mt-4">
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Marque</span>
                        <span>{product.brand || 'Non spécifié'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Modèle</span>
                        <span>{product.model || 'Non spécifié'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Catégorie</span>
                        <span>{product.category || 'Non spécifié'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Stock</span>
                        <span>{product.stock || 0} unités</span>
                      </div>
                    </div>

                    {/* Tailles */}
                    {product.sizes && product.sizes.length > 0 && (
                      <div className="py-2 border-b border-gray-100">
                        <span className="font-medium">Tailles disponibles:</span>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          {product.sizes.map((size: string) => (
                            <Badge key={size} variant="outline">{size}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Couleurs */}
                    {product.colors && product.colors.length > 0 && (
                      <div className="py-2 border-b border-gray-100">
                        <span className="font-medium">Couleurs disponibles:</span>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          {product.colors.map((color: string) => (
                            <Badge key={color} variant="outline">{color}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="details" className="mt-4">
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Prix original</span>
                        <span>{formatPrice(product.originalPrice) || 'Non spécifié'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Prix promotionnel</span>
                        <span>{formatPrice(product.promotionalPrice) || 'Non spécifié'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Suivi d'inventaire</span>
                        <span>{product.trackInventory !== false ? 'Activé' : 'Désactivé'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">Produit actif</span>
                        <span>{product.isActive !== false ? 'Oui' : 'Non'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">En promotion</span>
                        <span>{product.isOnSale ? 'Oui' : 'Non'}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-gray-100">
                        <span className="font-medium">ID Produit</span>
                        <span>#{product.id}</span>
                      </div>
                    </div>

                    {/* Mots-clés */}
                    {product.keywords && (
                      <div className="py-2 border-b border-gray-100">
                        <span className="font-medium">Mots-clés SEO:</span>
                        <div className="flex gap-2 mt-1 flex-wrap">
                          {product.keywords.split(',').map((keyword: string) => (
                            <Badge key={keyword.trim()} variant="secondary">{keyword.trim()}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={onClose} variant="outline">
            <X className="h-4 w-4 mr-2" />
            Fermer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}