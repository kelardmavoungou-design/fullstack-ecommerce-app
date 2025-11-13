import { useState, useEffect, useMemo } from "react";
import { Search, Filter, Grid, List, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { ShopGrid } from "./ShopGrid";
import { useShops } from "../contexts/ShopsContext";
import { Shop } from "../services/api";
import { useProducts } from "../components/ProductsContext";

interface Store {
  id: number;
  name: string;
  image: string;
  description: string;
  location: {
    zone: string;
    address: string;
    city: string;
  };
  rating?: number;
  reviews?: number;
  categories?: string[];
  phone?: string;
  hours?: string;
  delivery?: boolean;
  verified: boolean;
  email?: string;
  facebook_url?: string;
  twitter_url?: string;
  instagram_url?: string;
  youtube_url?: string;
  footer_description?: string;
}

interface StoresPageProps {
  onStoreClick?: (store: Store) => void;
  onViewProducts?: (storeName: string) => void;
}

export function StoresPage({ onViewProducts }: StoresPageProps) {
  const { shops, loading, error, refreshShops } = useShops();
  const { products } = useProducts();
  const [stores, setStores] = useState<Store[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [selectedZone, setSelectedZone] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load shops on component mount and set up periodic refresh
  useEffect(() => {
    const loadShops = async () => {
      await refreshShops();
    };

    loadShops();

    // Refresh shops every 30 seconds to show new shops
    const interval = setInterval(() => {
      refreshShops();
    }, 30000);

    return () => clearInterval(interval);
  }, [refreshShops]);

  // Extract unique zones dynamically from shops
  const zones = useMemo(() => {
    const uniqueZones = new Set<string>();
    shops.forEach((shop: Shop) => {
      if (shop.address) {
        const zone = shop.address.split(",")[0]?.trim();
        if (zone) uniqueZones.add(zone);
      }
    });
    return ["all", ...Array.from(uniqueZones).sort()];
  }, [shops]);

  // Extract unique categories dynamically from products AND shops
  const categories = useMemo(() => {
    const uniqueCategories = new Set<string>();
    
    // Add categories from products
    products.forEach(product => {
      if (product.category && product.category.trim() !== "") {
        uniqueCategories.add(product.category.trim());
      }
    });
    
    // Add categories from shops (if shop has a category field)
    shops.forEach((shop: Shop) => {
      if (shop.category && shop.category.trim() !== "") {
        // Handle comma-separated categories
        const shopCategories = shop.category.split(',').map(cat => cat.trim()).filter(cat => cat !== "");
        shopCategories.forEach(cat => uniqueCategories.add(cat));
      }
    });
    
    return ["all", ...Array.from(uniqueCategories).sort()];
  }, [products, shops]);

  // Get shop categories by mapping products to shops
  const shopCategoriesMap = useMemo(() => {
    const map: Record<number, string[]> = {};
    products.forEach(product => {
      // Find the shop for this product by matching boutique name
      if (product.boutique) {
        const shop = shops.find(s => s.name === product.boutique);
        if (product.category && shop) {
          if (!map[shop.id]) map[shop.id] = [];
          if (!map[shop.id].includes(product.category)) {
            map[shop.id].push(product.category);
          }
        }
      }
    });
    return map;
  }, [products, shops]);

  // Map API shops to Store interface whenever shops change
  useEffect(() => {
    const mappedStores: Store[] = shops.map((shop: Shop) => {
      return {
        id: shop.id,
        name: shop.name,
        image: shop.logo || "",
        description: shop.description || "",
        location: {
          zone: shop.address ? shop.address.split(",")[0]?.trim() || "" : "",
          address: shop.address || "",
          city: shop.address ? shop.address.split(",")[1]?.trim() || "" : "",
        },
        rating: shop.rating || 0,
        reviews: 0, // Reviews count not available in Shop interface currently
        categories: shopCategoriesMap[shop.id] || [],
        phone: shop.phone,
        hours: shop.opening_hours,
        verified: shop.is_active,
        email: shop.email,
        facebook_url: shop.facebook_url,
        twitter_url: shop.twitter_url,
        instagram_url: shop.instagram_url,
        youtube_url: shop.youtube_url,
        footer_description: shop.footer_description,
      };
    });
    setStores(mappedStores);
  }, [shops, shopCategoriesMap]);

  // Filter shops based on search, zone, and category
  const filteredStores = useMemo(() => {
    return stores.filter(store => {
      const searchLower = debouncedSearchTerm.toLowerCase();
      const matchesSearch = debouncedSearchTerm === "" ||
        store.name.toLowerCase().includes(searchLower) ||
        store.location.zone.toLowerCase().includes(searchLower) ||
        store.location.address.toLowerCase().includes(searchLower);
      
      const matchesZone = selectedZone === "all" || store.location.zone === selectedZone;
      
      const matchesCategory = selectedCategory === "all" ||
        (store.categories && store.categories.some(cat => cat === selectedCategory));

      return matchesSearch && matchesZone && matchesCategory;
    });
  }, [stores, debouncedSearchTerm, selectedZone, selectedCategory]);

  // Convert filtered stores to shops format for ShopGrid
  const filteredShopsForGrid = useMemo(() => {
    return shops.filter((shop: Shop) => {
      const store = stores.find(s => s.id === shop.id);
      return store && filteredStores.some(fs => fs.id === shop.id);
    });
  }, [shops, stores, filteredStores]);

  const handleViewProducts = (storeName: string) => {
    if (onViewProducts) {
      onViewProducts(storeName);
    } else {
      // Trouver l'ID de la boutique par son nom
      const store = stores.find(s => s.name === storeName);
      if (store) {
        window.location.href = `/shop/${store.id}`;
      }
    }
  };

  return (
    <div className="min-h-screen bg-somba-light">
      {/* Hero Section */}
      <div className="bg-somba-primary text-white py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4">Découvrez nos Boutiques Partenaires</h1>
            <p className="text-xl opacity-90">Trouvez les meilleurs magasins près de chez vous</p>
          </div>

          {/* Search Bar */}
          <div className="max-w-4xl mx-auto">
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Rechercher par nom de boutique, zone ou adresse..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-white text-gray-900 rounded-full border-somba-primary/30"
                    aria-label="Rechercher des boutiques"
                  />
                </div>
                <Select value={selectedZone} onValueChange={setSelectedZone}>
                  <SelectTrigger className="md:w-48 h-12 bg-white text-gray-900 border-somba-primary/30" aria-label="Filtrer par zone">
                    <SelectValue placeholder="Zone" />
                  </SelectTrigger>
                  <SelectContent>
                    {zones.map(zone => (
                      <SelectItem key={zone} value={zone}>
                        {zone === "all" ? "Toutes les zones" : zone}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="md:w-48 h-12 bg-white text-gray-900 border-somba-primary/30" aria-label="Filtrer par catégorie">
                    <SelectValue placeholder="Catégorie" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(category => (
                      <SelectItem key={category} value={category}>
                        {category === "all" ? "Toutes catégories" : category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters and Results */}
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-4">
            <p className="text-somba-primary">
              <span className="font-semibold">{filteredStores.length}</span> boutique(s) trouvée(s)
            </p>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-500">Filtres actifs:</span>
              {selectedZone !== "all" && (
                <Badge variant="secondary" className="bg-somba-accent text-white">
                  {selectedZone}
                </Badge>
              )}
              {selectedCategory !== "all" && (
                <Badge variant="secondary" className="bg-somba-accent text-white">
                  {selectedCategory}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant={viewMode === "grid" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("grid")}
              className={viewMode === "grid"
                ? "bg-somba-accent hover:bg-somba-accent/90"
                : "border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
              }
              aria-label="Vue en grille"
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === "list" ? "default" : "outline"}
              size="sm"
              onClick={() => setViewMode("list")}
              className={viewMode === "list"
                ? "bg-somba-accent hover:bg-somba-accent/90"
                : "border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
              }
              aria-label="Vue en liste"
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-somba-primary" />
            <span className="ml-2 text-somba-primary">Chargement des boutiques...</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-12">
            <div className="text-red-500 mb-4">
              <Search className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="font-medium text-red-900 mb-2">Erreur de chargement</h3>
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* Stores Grid/List */}
        <ShopGrid
          shops={filteredShopsForGrid}
          loading={loading}
          error={error}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onViewProducts={handleViewProducts}
          showActions={true}
          showFilters={true}
          showViewAll={false}
        />

        {!loading && !error && filteredStores.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 mb-4">
              <Search className="h-12 w-12 mx-auto" />
            </div>
            <h3 className="font-medium text-gray-900 mb-2">Aucune boutique trouvée</h3>
            <p className="text-gray-500">
              Essayez de modifier vos critères de recherche ou de naviguer dans toutes les catégories.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}