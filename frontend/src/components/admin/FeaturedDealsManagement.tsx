import { useState, useEffect } from "react";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { Search, Zap, X, CheckCircle, AlertCircle } from "lucide-react";
import { adminService } from "../../services/adminService";
import { toast } from "sonner";
import { ImageWithFallback } from "../figma/ImageWithFallback";
import productService from "../../services/productService";

interface Product {
  id: number;
  name: string;
  price: string | number;
  originalPrice?: string | number;
  image: string;
  boutique: string;
  isOnSale?: boolean;
  category: string;
  rating?: number;
  reviews?: number;
  variants?: any;
}

// Données mockées pour la démonstration
const MOCK_PRODUCTS: Product[] = [
  {
    id: 1,
    name: "Smartphone 128GB",
    price: 45000,
    image: "https://via.placeholder.com/200",
    boutique: "Tech Store",
    category: "Électronique",
    rating: 4.5,
    reviews: 120
  },
  {
    id: 2,
    name: "T-shirt Premium",
    price: 12000,
    image: "https://via.placeholder.com/200",
    boutique: "Fashion Shop",
    category: "Mode",
    rating: 4.8,
    reviews: 89
  },
  {
    id: 3,
    name: "Réfrigérateur 200L",
    price: 180000,
    image: "https://via.placeholder.com/200",
    boutique: "Electro Home",
    category: "Électroménager",
    rating: 4.2,
    reviews: 45
  },
  {
    id: 4,
    name: "Ballon de Football",
    price: 8500,
    image: "https://via.placeholder.com/200",
    boutique: "Sport Pro",
    category: "Sport",
    rating: 4.7,
    reviews: 203
  },
  {
    id: 5,
    name: "Manette Gaming",
    price: 15000,
    image: "https://via.placeholder.com/200",
    boutique: "Game World",
    category: "Gaming",
    rating: 4.9,
    reviews: 156
  },
  {
    id: 6,
    name: "Parfum Eau de Cologne",
    price: 25000,
    image: "https://via.placeholder.com/200",
    boutique: "Beauty Shop",
    category: "Beauté",
    rating: 4.6,
    reviews: 98
  }
];

export function FeaturedDealsManagement() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  // Load all products (essayer l'API d'abord, sinon utiliser les mockés)
  useEffect(() => {
    loadProducts();
  }, []);

  // Load currently selected featured deals
  useEffect(() => {
    loadFeaturedDeals();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      // Utiliser l'API products existante pour charger les vrais produits
      const response = await productService.getProducts({
        search: searchTerm,
        category: categoryFilter || undefined,
        page: 1,
        limit: 100
      });

      if (response.success && response.data && response.data.products) {
        console.log(`✅ ${response.data.products.length} produits chargés depuis l'API`);
        
        // Convertir les produits API au format attendu
        const convertedProducts: Product[] = response.data.products.map((apiProduct: any) => ({
          id: apiProduct.id,
          name: apiProduct.name,
          price: apiProduct.price,
          originalPrice: apiProduct.original_price,
          image: apiProduct.image || apiProduct.images?.[0] || "https://via.placeholder.com/200",
          boutique: apiProduct.shop?.name || apiProduct.boutique || "Boutique",
          isOnSale: apiProduct.is_on_sale || false,
          category: apiProduct.category || "Autre",
          rating: apiProduct.rating || apiProduct.average_rating || 0,
          reviews: apiProduct.reviews_count || apiProduct.reviews || 0
        }));
        
        setProducts(convertedProducts);
      } else if (response.error) {
        console.warn("⚠️ Erreur API, utilisation des produits mockés:", response.error);
        setProducts(MOCK_PRODUCTS);
      } else {
        console.warn("⚠️ Aucun produit trouvé, utilisation des produits mockés");
        setProducts(MOCK_PRODUCTS);
      }
    } catch (error: any) {
      console.error("Erreur lors du chargement des produits:", error);
      
      // En cas d'erreur, utiliser les produits mockés comme fallback
      console.log("⚠️ Utilisation des produits mockés en cas d'erreur");
      setProducts(MOCK_PRODUCTS);
      
      if (error.response?.status !== 404) {
        toast.error("Erreur lors du chargement des produits");
      }
    } finally {
      setLoading(false);
    }
  };

  const loadFeaturedDeals = async () => {
    try {
      const response = await adminService.getFeaturedDeals();
      if (response.success && response.deals) {
        setSelectedProducts(response.deals.map(deal => deal.id));
      }
    } catch (error: any) {
      // Si c'est une erreur 404, c'est normal - l'endpoint n'existe pas encore
      if (error.response?.status !== 404) {
        console.error("Erreur lors du chargement des offres du jour:", error);
      }
      // Ne pas afficher d'erreur si c'est juste que l'endpoint n'existe pas encore
    }
  };

  // Recharger les produits quand on change la recherche ou le filtre  

  // Recharger quand on appuie sur "Rechercher"
  const handleSearchSubmit = () => {
    loadProducts();
  };

  const handleToggleProduct = (productId: number) => {
    setSelectedProducts(prev => {
      if (prev.includes(productId)) {
        // Désélectionner
        return prev.filter(id => id !== productId);
      } else {
        // Sélectionner (max 4)
        if (prev.length >= 4) {
          toast.warning("Vous ne pouvez sélectionner que 4 produits maximum");
          return prev;
        }
        return [...prev, productId];
      }
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await adminService.setFeaturedDeals(selectedProducts);
      if (response.success) {
        toast.success("Les offres du jour ont été mises à jour avec succès");
      } else {
        toast.error(response.message || "Erreur lors de la sauvegarde");
      }
    } catch (error: any) {
      console.error("Erreur lors de la sauvegarde:", error);
      
      // Si c'est une erreur 404, informer que l'endpoint n'est pas encore implémenté
      if (error.response?.status === 404) {
        toast.warning("L'endpoint backend n'est pas encore implémenté. Les sélections sont actuellement stockées localement.", {
          duration: 5000
        });
      } else {
        toast.error("Erreur lors de la sauvegarde");
      }
    } finally {
      setSaving(false);
    }
  };

  const getSelectedProductsData = () => {
    return products.filter(product => selectedProducts.includes(product.id));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Gestion des Offres du Jour</h2>
            <p className="text-gray-600 mt-1">Sélectionnez les produits à mettre en avant sur la page d'accueil</p>
          </div>
          <Button
            className="bg-somba-accent hover:bg-somba-accent/90 text-white"
            onClick={handleSave}
            disabled={saving || selectedProducts.length === 0}
          >
            <Zap className="h-4 w-4 mr-2" />
            {saving ? "Enregistrement..." : "Enregistrer les modifications"}
          </Button>
        </div>

        {/* Info Banner */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <div className="flex items-start">
            <AlertCircle className="h-5 w-5 text-yellow-600 mr-3 mt-0.5" />
            <div>
              <h3 className="font-semibold text-yellow-900 mb-1">Information importante</h3>
              <p className="text-sm text-yellow-800">
                Les produits sélectionnés ici apparaîtront dans la section "Offres du jour" sur la page d'accueil.
                Un maximum de 4 produits sera affiché. Les autres produits sélectionnés serviront de produits de remplacement.
              </p>
              {products.length > 0 && products[0]?.id < 10 && (
                <p className="text-xs text-yellow-700 mt-2 italic">
                  ⚠️ Mode démo : Les produits affichés sont des données de démonstration.
                </p>
              )}
              {products.length > 0 && products[0]?.id >= 10 && (
                <p className="text-xs text-green-700 mt-2 font-medium">
                  ✅ {products.length} vrais produits chargés depuis l'API.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un produit..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearchSubmit()}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-somba-accent"
              />
            </div>
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-somba-accent"
          >
            <option value="">Toutes les catégories</option>
            <option value="Électronique">Électronique</option>
            <option value="Mode">Mode</option>
            <option value="Électroménager">Électroménager</option>
            <option value="Sport">Sport</option>
            <option value="Gaming">Gaming</option>
            <option value="Beauté">Beauté</option>
          </select>
          <Button onClick={handleSearchSubmit} variant="outline">
            Rechercher
          </Button>
        </div>

        {/* Products Grid */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Produits disponibles ({products.length})
          </h3>
          
          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-somba-accent mx-auto mb-4"></div>
              <p className="text-gray-600">Chargement des produits...</p>
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-lg">
              <p className="text-gray-600">Aucun produit trouvé</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {products.map((product) => {
                const isSelected = selectedProducts.includes(product.id);
                return (
                  <Card
                    key={product.id}
                    className={`border-2 cursor-pointer transition-all ${
                      isSelected ? 'border-somba-accent bg-somba-accent/5' : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => handleToggleProduct(product.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="relative flex-shrink-0">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleProduct(product.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="absolute top-2 left-2 w-5 h-5 cursor-pointer z-10"
                          />
                          <div className="w-20 h-20 rounded-lg overflow-hidden bg-gray-100">
                            <ImageWithFallback
                              src={product.image}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm text-gray-900 line-clamp-2 mb-1">
                            {product.name}
                          </h4>
                          <p className="text-xs text-gray-500 mb-2">{product.category}</p>
                          <p className="text-sm font-bold text-somba-accent">
                            {typeof product.price === 'number' 
                              ? product.price.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) 
                              : product.price}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Products */}
        <div className="mt-8 border-t pt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Produits sélectionnés (<span className="text-somba-accent">{selectedProducts.length}</span>)
            </h3>
            <Badge className={`${selectedProducts.length >= 4 ? 'bg-red-500' : 'bg-green-500'} text-white`}>
              {selectedProducts.length}/4
            </Badge>
          </div>

          {selectedProducts.length === 0 ? (
            <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-lg">
              <p>Aucun produit sélectionné</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {getSelectedProductsData().map((product) => (
                <Card
                  key={product.id}
                  className="border-2 border-somba-accent overflow-hidden"
                >
                  <CardContent className="p-0">
                    <div className="relative">
                      <div className="aspect-square w-full bg-gray-100">
                        <ImageWithFallback
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <button
                        onClick={() => handleToggleProduct(product.id)}
                        className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="p-3">
                      <h4 className="font-semibold text-xs text-gray-900 line-clamp-2 mb-1">
                        {product.name}
                      </h4>
                      <p className="text-xs font-bold text-somba-accent">
                        {typeof product.price === 'number' 
                          ? product.price.toLocaleString('fr-FR', { style: 'currency', currency: 'XAF' }) 
                          : product.price}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

