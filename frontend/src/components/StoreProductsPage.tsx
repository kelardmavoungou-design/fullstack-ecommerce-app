import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { 
  ArrowLeft, 
  Eye, 
  EyeOff, 
  Megaphone, 
  Percent, 
  Trash2, 
  Edit, 
  Search,
  Filter,
  MoreVertical,
  Package,
  Star,
  Calendar,
  DollarSign,
  Settings,
  Grid3X3,
  List,
  SortAsc,
  Download,
  Upload,
  RefreshCw,
  Plus,
  X,
  Check,
  AlertCircle
} from 'lucide-react';
import { useProducts } from './ProductsContext';
import { useStores } from './StoresContext';
import { toast } from 'sonner';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from './ui/dropdown-menu';
import { Switch } from './ui/switch';

interface StoreProductsPageProps {
  onBack?: () => void;
}

export function StoreProductsPage({ onBack }: StoreProductsPageProps) {
  const { storeId } = useParams<{ storeId: string }>();
  const navigate = useNavigate();
  const { products, updateProduct, deleteProduct } = useProducts();
  const { stores } = useStores();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [isLoading, setIsLoading] = useState(false);

  // Trouver la boutique correspondante
  const store = stores.find(s => s.id === parseInt(storeId || '0'));
  
  // Filtrer les produits de cette boutique
  const storeProducts = products.filter(product => 
    product.storeId === parseInt(storeId || '0')
  );

  const getFilteredProducts = () => {
    let filtered = storeProducts.filter(product => {
      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           product.category.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === "all" ||
                           (statusFilter === "visible" && (product.visible !== false)) ||
                           (statusFilter === "hidden" && (product.visible === false)) ||
                           (statusFilter === "promotion" && product.isOnSale) ||
                           (statusFilter === "advertising" && product.isAdvertising);
      return matchesSearch && matchesStatus;
    });

    // Tri des produits
    filtered.sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
          break;
        case 'price':
          aValue = parseFloat(a.price.replace(/[^\d]/g, ''));
          bValue = parseFloat(b.price.replace(/[^\d]/g, ''));
          break;
        case 'created':
          aValue = new Date(a.createdAt).getTime();
          bValue = new Date(b.createdAt).getTime();
          break;
        case 'sales':
          aValue = a.stats?.totalSold || 0;
          bValue = b.stats?.totalSold || 0;
          break;
        default:
          aValue = a.name.toLowerCase();
          bValue = b.name.toLowerCase();
      }

      if (sortOrder === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    return filtered;
  };

  const handleProductAction = async (productId: number, action: string) => {
    setIsLoading(true);
    try {
      const product = storeProducts.find(p => p.id === productId);
      if (!product) return;

      switch (action) {
        case 'toggle-visibility':
          const newVisible = product.visible === false ? true : false;
          await updateProduct(productId, { visible: newVisible });
          toast.success(newVisible ? '✅ Produit affiché avec succès' : '👁️ Produit masqué');
          break;
        case 'toggle-promotion':
          const newPromotion = product.isOnSale ? false : true;
          await updateProduct(productId, { isOnSale: newPromotion });
          toast.success(newPromotion ? '🏷️ Produit mis en promotion' : '❌ Promotion supprimée');
          break;
        case 'toggle-advertising':
          const newAdvertising = product.isAdvertising ? false : true;
          await updateProduct(productId, { isAdvertising: newAdvertising });
          toast.success(newAdvertising ? '📢 Produit mis en publicité' : '🔇 Publicité supprimée');
          break;
        case 'delete':
          if (window.confirm('Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible.')) {
            await deleteProduct(productId);
            toast.success('🗑️ Produit supprimé avec succès');
          }
          break;
      }
    } catch (error) {
      console.error('Erreur lors de l\'action:', error);
      toast.error('❌ Erreur lors de l\'action');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkAction = async (action: string) => {
    if (selectedProducts.length === 0) {
      toast.error('Aucun produit sélectionné');
      return;
    }

    try {
      for (const productId of selectedProducts) {
        await handleProductAction(productId, action);
      }
      setSelectedProducts([]);
      setIsBulkMode(false);
      toast.success(`Action effectuée sur ${selectedProducts.length} produit(s)`);
    } catch (error) {
      console.error('Erreur lors de l\'action groupée:', error);
      toast.error('Erreur lors de l\'action groupée');
    }
  };

  const handleSelectProduct = (productId: number, checked: boolean) => {
    if (checked) {
      setSelectedProducts(prev => [...prev, productId]);
    } else {
      setSelectedProducts(prev => prev.filter(id => id !== productId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(getFilteredProducts().map(p => p.id));
    } else {
      setSelectedProducts([]);
    }
  };

  const getStatusBadge = (product: any) => {
    if (product.visible === false) {
      return <Badge className="bg-gray-100 text-gray-800">Masqué</Badge>;
    }
    if (product.isAdvertising) {
      return <Badge className="bg-blue-100 text-blue-800">Publicité</Badge>;
    }
    if (product.isOnSale) {
      return <Badge className="bg-orange-100 text-orange-800">Promotion</Badge>;
    }
    return <Badge className="bg-green-100 text-green-800">Affiché</Badge>;
  };

  const formatPrice = (price: string) => {
    const cleaned = String(price)
      .replace(/\s?(F\s*CFA|FCFA|CFA|XOF)\b/gi, '')
      .trim();
    return cleaned + ' FCFA';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  if (!store) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-96">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-4">Boutique non trouvée</h2>
            <Button onClick={() => navigate('/seller-dashboard')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour au tableau de bord
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header moderne avec gradient */}
      <div className="bg-somba-primary shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center space-x-6">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/seller-dashboard')}
                className="flex items-center text-white hover:bg-white/10 transition-all duration-200"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Retour
              </Button>
              <div className="text-white">
                <h1 className="text-2xl font-bold mb-1">
                  Gestion des produits
                </h1>
                <div className="flex items-center space-x-4 text-blue-100">
                  <span className="flex items-center">
                    <Package className="h-4 w-4 mr-1" />
                    {store.name}
                  </span>
                  <span className="text-sm">
                    {storeProducts.length} produit(s)
                  </span>
                  <span className="text-sm">
                    Propriétaire: {store.owner}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
                className="bg-white/10 border-white/20 text-white hover:bg-white/20 transition-all duration-200"
              >
                {viewMode === 'list' ? <Grid3X3 className="h-4 w-4 mr-2" /> : <List className="h-4 w-4 mr-2" />}
                {viewMode === 'list' ? 'Grille' : 'Liste'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBulkMode(!isBulkMode)}
                className={`transition-all duration-200 ${
                  isBulkMode 
                    ? 'bg-yellow-500 border-yellow-400 text-white hover:bg-yellow-600' 
                    : 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                }`}
              >
                <Settings className="h-4 w-4 mr-2" />
                Actions groupées
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Barre de recherche et filtres modernes */}
        <Card className="mb-8 shadow-lg border-0 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row gap-6">
              {/* Barre de recherche */}
              <div className="flex-1">
                <div className="relative group">
                  {/* <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5 group-focus-within:text-blue-500 transition-colors" /> */}
                  <Input
                    placeholder="Rechercher par nom ou catégorie..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-12 pr-4 py-3 text-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl transition-all duration-200"
                  />
                  {searchQuery && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              
              {/* Filtres et contrôles */}
              <div className="flex flex-wrap gap-3">
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Actions groupées modernes */}
        {isBulkMode && (
          <Card className="mb-8 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-200 shadow-lg">
            <CardContent className="p-6">
              <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">
                      <Check className="h-5 w-5 text-white" />
                    </div>
                    <span className="text-lg font-semibold text-yellow-800">
                      {selectedProducts.length} produit(s) sélectionné(s)
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedProducts([])}
                    className="border-yellow-300 text-yellow-700 hover:bg-yellow-100"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Désélectionner tout
                  </Button>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('toggle-visibility')}
                    className="border-green-300 text-green-700 hover:bg-green-100 hover:border-green-400"
                  >
                    <Eye className="h-4 w-4 mr-2" />
                    Masquer/Afficher
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('toggle-promotion')}
                    className="border-orange-300 text-orange-700 hover:bg-orange-100 hover:border-orange-400"
                  >
                    <Percent className="h-4 w-4 mr-2" />
                    Promotion
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('toggle-advertising')}
                    className="border-blue-300 text-blue-700 hover:bg-blue-100 hover:border-blue-400"
                  >
                    <Megaphone className="h-4 w-4 mr-2" />
                    Publicité
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleBulkAction('delete')}
                    className="border-red-300 text-red-700 hover:bg-red-100 hover:border-red-400"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Supprimer
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tableau des produits moderne */}
        <Card className="shadow-xl border-0 overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                  <tr>
                    {isBulkMode && (
                      <th className="px-6 py-4 text-left">
                        <div className="flex items-center">
                          <input
                            type="checkbox"
                            checked={selectedProducts.length === getFilteredProducts().length && getFilteredProducts().length > 0}
                            onChange={(e) => handleSelectAll(e.target.checked)}
                            className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                          />
                        </div>
                      </th>
                    )}
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                      Produit
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                      Statut
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                      Prix
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                      Ventes
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-bold text-gray-700 uppercase tracking-wider">
                      Créé
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-100">
                  {getFilteredProducts().map((product, index) => (
                    <tr 
                      key={product.id} 
                      className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${
                        index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                      }`}
                    >
                      {isBulkMode && (
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={selectedProducts.includes(product.id)}
                              onChange={(e) => handleSelectProduct(product.id, e.target.checked)}
                              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                            />
                          </div>
                        </td>
                      )}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-4">
                          <div className="relative">
                            <div className="w-16 h-16 rounded-xl overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 flex-shrink-0 shadow-md">
                              <img
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            {/* Indicateurs de statut sur l'image */}
                            <div className="absolute -top-1 -right-1 flex flex-col space-y-1">
                              {product.isOnSale && (
                                <div className="w-3 h-3 bg-orange-500 rounded-full border-2 border-white shadow-sm"></div>
                              )}
                              {product.isAdvertising && (
                                <div className="w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm"></div>
                              )}
                              {product.visible === false && (
                                <div className="w-3 h-3 bg-gray-500 rounded-full border-2 border-white shadow-sm"></div>
                              )}
                            </div>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-base font-semibold text-gray-900 truncate">
                              {product.name}
                            </div>
                            <div className="text-sm text-gray-500 flex items-center">
                              <Package className="h-3 w-3 mr-1" />
                              {product.category}
                            </div>
                            {product.rating && (
                              <div className="flex items-center mt-1">
                                <Star className="h-3 w-3 text-yellow-400 fill-current" />
                                <span className="text-xs text-gray-600 ml-1">
                                  {product.rating} ({product.reviews} avis)
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col space-y-1">
                          {getStatusBadge(product)}
                          <div className="text-xs text-gray-500">
                            {product.inStock ? 'En stock' : 'Rupture'}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-lg font-bold text-gray-900">
                            {formatPrice(product.price)}
                          </div>
                          {product.originalPrice && (
                            <div className="text-sm text-gray-500 line-through">
                              {formatPrice(product.originalPrice)}
                            </div>
                          )}
                          {product.isOnSale && (
                            <div className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full inline-block">
                              En promotion
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-sm text-gray-900">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-2">
                            <Package className="h-4 w-4 text-green-600" />
                          </div>
                          <div>
                            <div className="font-semibold">{product.stats?.totalSold || 0}</div>
                            <div className="text-xs text-gray-500">vendus</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center text-sm text-gray-500">
                          <Calendar className="h-4 w-4 mr-2 text-gray-400" />
                          <div>
                            <div className="font-medium">{formatDate(product.createdAt)}</div>
                            <div className="text-xs text-gray-400">
                              {new Date(product.createdAt).toLocaleTimeString('fr-FR', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            {getFilteredProducts().length === 0 && (
              <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Package className="h-12 w-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Aucun produit trouvé
                </h3>
                <p className="text-gray-500 mb-6 max-w-md mx-auto">
                  {searchQuery || statusFilter !== 'all' 
                    ? 'Aucun produit ne correspond à vos critères de recherche. Essayez de modifier vos filtres.'
                    : 'Cette boutique n\'a pas encore de produits. Commencez par ajouter votre premier produit.'}
                </p>
                {!searchQuery && statusFilter === 'all' && (
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                    <Plus className="h-4 w-4 mr-2" />
                    Ajouter un produit
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
