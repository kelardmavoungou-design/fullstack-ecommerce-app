import React from 'react';
import { useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  ShoppingCart, User, Search, Menu, X, Store, Home, Package, Settings, LogOut,
  ShoppingBag, Heart, ChevronDown, Clock,
  Smartphone, Laptop, Shirt, Home as HomeIcon, BookOpen,
  Car, Dumbbell, Filter, SortAsc
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { CartDrawer } from './CartDrawer';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { useAuth } from './AuthContext';
import { useCart } from './CartContext';
import { useStableNavigation } from '../hooks/useStableNavigation';
import { ShopNavigation } from './ShopNavigation';
import { Logo } from './Logo';

interface NavigationHeaderProps {
  onNavigateToCategory?: (category: string) => void;
}

export function NavigationHeader({ onNavigateToCategory }: NavigationHeaderProps) {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const { user, logout } = useAuth();
  const { items } = useCart();
  const { stableNavigate, navigateToCategory, navigateToStore, navigateToSearch } = useStableNavigation();

  // Debug logging
  console.log('🔍 NavigationHeader - User:', user);
  console.log('🔍 NavigationHeader - User avatar:', user?.avatar);
  console.log('🔍 NavigationHeader - User role:', user?.role);
  console.log('🔍 NavigationHeader - Is authenticated:', !!user);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  // Catégories de produits alignées avec App.tsx
  const productCategories = [
    {
      id: 'Électronique',
      name: 'Électronique',
      icon: <Smartphone className="h-4 w-4" />,
      subcategories: [
        'Téléphones & Accessoires',
        'Ordinateurs & Tablettes',
        'Audio & Hi-Fi',
        'TV & Vidéo',
        'Gaming',
        'Caméras & Photos'
      ]
    },
    {
      id: 'Mode',
      name: 'Mode & Beauté',
      icon: <Shirt className="h-4 w-4" />,
      subcategories: [
        'Vêtements Homme',
        'Vêtements Femme',
        'Chaussures',
        'Montres & Bijoux',
        'Beauté & Santé',
        'Sacs & Maroquinerie'
      ]
    },
    {
      id: 'Électroménager',
      name: 'Électroménager',
      icon: <HomeIcon className="h-4 w-4" />,
      subcategories: [
        'Cuisine',
        'Ménage',
        'Climatisation',
        'Sécurité',
        'Éclairage',
        'Bricolage'
      ]
    },
    {
      id: 'Sport',
      name: 'Sports & Loisirs',
      icon: <Dumbbell className="h-4 w-4" />,
      subcategories: [
        'Fitness',
        'Foot',
        'Basket',
        'Running',
        'Vélos & Accessoires',
        'Jeux & Jouets'
      ]
    },
    {
      id: 'Gaming',
      name: 'Gaming',
      icon: <BookOpen className="h-4 w-4" />,
      subcategories: [
        'Consoles',
        'PC Gaming',
        'Accessoires',
        'Jeux',
        'Streaming',
        'VR'
      ]
    },
    {
      id: 'Beauté',
      name: 'Beauté',
      icon: <Car className="h-4 w-4" />,
      subcategories: [
        'Maquillage',
        'Soins',
        'Parfums',
        'Cheveux',
        'Ongles',
        'Accessoires'
      ]
    }
  ];

  // Boutiques populaires - utiliser des IDs numériques pour la compatibilité
  const popularStores = [
    {
      id: 1,
      name: 'TechZone Pro',
      category: 'Électronique',
      rating: 4.8,
      products: '15,000+',
      icon: <Laptop className="h-4 w-4" />,
      badge: 'Top Vendeur'
    },
    {
      id: 2,
      name: 'Fashion Hub',
      category: 'Mode',
      rating: 4.6,
      products: '8,500+',
      icon: <Shirt className="h-4 w-4" />,
      badge: 'Nouveau'
    },
    {
      id: 3,
      name: 'Home Center',
      category: 'Maison',
      rating: 4.7,
      products: '12,000+',
      icon: <HomeIcon className="h-4 w-4" />,
      badge: 'Populaire'
    },
    {
      id: 4,
      name: 'Sports World',
      category: 'Sports',
      rating: 4.5,
      products: '6,200+',
      icon: <Dumbbell className="h-4 w-4" />,
      badge: 'Premium'
    }
  ];

  const handleLogout = () => {
    logout();
    // Navigation stable vers l'accueil
    stableNavigate('/', { replace: true });
    setIsMobileMenuOpen(false);
  };

  const handleNavigation = (path: string) => {
    // Navigation stable avec remplacement d'historique
    stableNavigate(path, { replace: true, preventDuplicates: true });
    setIsMobileMenuOpen(false);
  };

  // Fonction pour obtenir le nom d'affichage de la catégorie
  const getCategoryDisplayName = (categoryId: string) => {
    const category = productCategories.find(cat => cat.id === categoryId);
    return category ? category.name : 'Tous';
  };

  // Fonction pour gérer la sélection de catégorie
  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      // Navigation stable vers la page des articles avec la recherche et la catégorie
      if (selectedCategory === 'all') {
        navigateToSearch(searchQuery.trim());
      } else {
        stableNavigate(`/articles?category=${selectedCategory}&search=${encodeURIComponent(searchQuery.trim())}`);
      }
      
      // Fermer les suggestions après la recherche
      setSearchQuery('');
    }
  };

  const getUserInitials = (name: string) => {
    if (!name) return '';
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <header className="bg-gradient-to-r from-slate-50 via-white to-slate-50 shadow-lg border-b border-somba-primary/20 sticky top-0 z-40 backdrop-blur-sm bg-white/95">
      <div className="container mx-auto px-4">
        {/* Top Bar */}
        <div className="flex items-center justify-between py-4">
          {/* Logo */}
          <Logo 
            size="lg"
            showText={false}
            onClick={() => handleNavigation('home')}
          />

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-2xl mx-8">
            <form onSubmit={handleSearch} className="w-full">
              <div className="relative">
                {/* Conteneur principal avec design moderne */}
                <div className="relative flex items-center bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all duration-200 focus-within:border-somba-accent focus-within:ring-2 focus-within:ring-somba-accent/20 focus-within:shadow-lg">
                  
                  {/* Bouton de catégorie moderne */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="flex items-center gap-2 px-4 py-3 text-sm font-medium text-somba-primary bg-gray-50 hover:bg-gray-100 border-r border-gray-200 rounded-l-xl transition-colors duration-200"
                      >
                        <SortAsc className="h-4 w-4" />
                        <span>{getCategoryDisplayName(selectedCategory)}</span>
                        <ChevronDown className="h-3 w-3" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="start">
                      <DropdownMenuLabel>Rechercher dans</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleCategorySelect('all')}>
                        <Package className="mr-2 h-4 w-4" />
                        Tous les produits
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCategorySelect('Électronique')}>
                        <Smartphone className="mr-2 h-4 w-4" />
                        Électronique
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCategorySelect('Mode')}>
                        <Shirt className="mr-2 h-4 w-4" />
                        Mode & Beauté
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCategorySelect('Électroménager')}>
                        <HomeIcon className="mr-2 h-4 w-4" />
                        Électroménager
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCategorySelect('Sport')}>
                        <Dumbbell className="mr-2 h-4 w-4" />
                        Sports & Loisirs
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCategorySelect('Gaming')}>
                        <BookOpen className="mr-2 h-4 w-4" />
                        Gaming
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCategorySelect('Beauté')}>
                        <Car className="mr-2 h-4 w-4" />
                        Beauté
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {/* Icône de recherche moderne */}
                  {/* <Search className="absolute left-20 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" /> */}

                  {/* Champ de saisie moderne */}
                  <Input 
                    type="text" 
                    placeholder="Rechercher sur SOMBA..." 
                    value={searchQuery} 
                    onChange={(e) => setSearchQuery(e.target.value)} 
                    className="flex-1 pl-12 pr-14 py-3 bg-transparent border-0 text-gray-700 placeholder-gray-400 focus:ring-0 focus:outline-none text-sm font-medium" 
                  />

                  {/* Bouton de recherche moderne */}
                  <button 
                    type="submit" 
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 rounded-lg bg-somba-accent hover:bg-somba-accent/90 text-white transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-somba-accent/50"
                  > 
                    <Search className="h-4 w-4" /> 
                  </button>
                </div>

                {/* Suggestions de recherche modernes */}
                {searchQuery.length > 2 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="p-4">
                      <div className="text-sm font-medium text-somba-primary mb-3">
                        Suggestions pour "{searchQuery}" 
                        {selectedCategory !== 'all' && (
                          <span className="text-somba-accent"> dans {getCategoryDisplayName(selectedCategory)}</span>
                        )}
                      </div>
                      <div className="space-y-2">
                        <div 
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer transition-colors duration-200"
                          onClick={() => {
                            if (selectedCategory === 'all') {
                              navigateToSearch(searchQuery.trim());
                            } else {
                              stableNavigate(`/articles?category=${selectedCategory}&search=${encodeURIComponent(searchQuery.trim())}`);
                            }
                            // Fermer les suggestions après navigation
                            setSearchQuery('');
                          }}
                        >
                          <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                            <Search className="h-4 w-4" />
                          </div>
                          <span className="text-sm font-medium text-gray-700">
                            {searchQuery} dans {getCategoryDisplayName(selectedCategory)}
                          </span>
                        </div>
                        
                        {selectedCategory === 'all' && (
                          <>
                            <div 
                              className="flex items-center gap-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer transition-colors duration-200"
                              onClick={() => {
                                stableNavigate(`/articles?category=Électronique&search=${encodeURIComponent(searchQuery.trim())}`);
                                setSearchQuery('');
                              }}
                            >
                              <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                                <Smartphone className="h-4 w-4" />
                              </div>
                              <span className="text-sm font-medium text-gray-700">{searchQuery} dans Électronique</span>
                            </div>
                            <div 
                              className="flex items-center gap-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer transition-colors duration-200"
                              onClick={() => {
                                stableNavigate(`/articles?category=Mode&search=${encodeURIComponent(searchQuery.trim())}`);
                                setSearchQuery('');
                              }}
                            >
                              <div className="p-2 rounded-lg bg-pink-100 text-pink-600">
                                <Shirt className="h-4 w-4" />
                              </div>
                              <span className="text-sm font-medium text-gray-700">{searchQuery} dans Mode & Beauté</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </form>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {/* Cart */}
            <CartDrawer
              onNavigateToRegister={() => handleNavigation('/register')}
              onNavigateToCheckout={() => handleNavigation('checkout')}
            >
              <Button variant="ghost" className="relative p-2 hover:bg-somba-light">
                <ShoppingCart className="h-6 w-6 text-somba-primary" />
                {totalItems > 0 && (
                  <span className="absolute -top-1 -right-1 bg-somba-accent text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {totalItems > 9 ? '9+' : totalItems}
                  </span>
                )}
              </Button>
            </CartDrawer>

            {/* User Menu */}
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                      {(() => {
                        const avatarUrl = user.avatar ? (user.avatar.startsWith('http') ? user.avatar : `${(import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace('/api', '')}${user.avatar}`) : undefined;
                        console.log('🖼️ Avatar URL:', avatarUrl);
                        return <AvatarImage src={avatarUrl} alt={user.full_name} />;
                      })()}
                      <AvatarFallback className="bg-somba-accent text-white">
                        {getUserInitials(user.full_name)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none text-somba-primary">{user.full_name}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleNavigation('/dashboard')}>
                    <User className="mr-2 h-4 w-4" />
                    <span>Mon profil</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleNavigation('/dashboard')}>
                    <ShoppingBag className="mr-2 h-4 w-4" />
                    <span>Mes Commandes</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleNavigation('/dashboard')}>
                    <Heart className="mr-2 h-4 w-4" />
                    <span>Mes Favoris</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleNavigation('/dashboard')}>
                    <Settings className="mr-2 h-4 w-4" />
                    <span>Paramètres</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>Déconnexion</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden md:flex items-center space-x-2">
                <Link to="/login">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-somba-primary hover:bg-somba-primary"
                  >
                    Connexion
                  </Button>
                </Link>
                <Link to="/register">
                  <Button
                    size="sm"
                    className="bg-somba-accent hover:bg-somba-accent/90"
                  >
                    Inscription
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <Button
              variant="ghost"
              className="md:hidden p-2"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6 text-somba-primary" />
              ) : (
                <Menu className="h-6 w-6 text-somba-primary" />
              )}
            </Button>
          </div>
        </div>

        {/* Navigation Menu - Desktop avec menus déroulants inspirés d'Amazon */}
        <nav className="hidden md:flex items-center space-x-2 py-4 border-t border-somba-primary/20 bg-gradient-to-r from-slate-50/50 to-white/50">
          {/* Accueil */}
          <Link
            to="/"
            className={`flex items-center space-x-1 px-4 py-2 rounded-lg transition-all duration-200 ${location.pathname === '/'
              ? 'bg-somba-accent text-white shadow-md'
              : 'text-somba-primary hover:bg-somba-light hover:shadow-sm'
              }`}
          >
            <Home className="h-4 w-4" />
            <span className="font-medium">Accueil</span>
          </Link>

          {/* Catalogue avec menu déroulant */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                className={`flex items-center space-x-1 px-4 py-2 rounded-lg transition-all duration-200 ${location.pathname === '/articles'
                  ? 'bg-somba-accent text-white shadow-md'
                  : 'text-somba-primary hover:bg-somba-light hover:shadow-sm'
                  }`}
              >
                <Package className="h-4 w-4" />
                <span className="font-medium">Catalogue</span>
                <ChevronDown className="h-3 w-3 ml-1" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[600px] p-4" align="start">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <DropdownMenuLabel className="text-lg font-semibold text-somba-primary mb-3">
                    Toutes les catégories
                  </DropdownMenuLabel>
                  <div className="space-y-2">
                    {productCategories.map((category) => (
                      <div key={category.id} className="group">
                        <DropdownMenuItem
                          className="flex items-center space-x-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer"
                          onClick={() => onNavigateToCategory ? onNavigateToCategory(category.id) : navigateToCategory(category.id)}
                        >
                          <div className="text-somba-primary group-hover:text-somba-accent transition-colors">
                            {category.icon}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium text-somba-primary group-hover:text-somba-accent transition-colors">
                              {category.name}
                            </div>
                          </div>
                        </DropdownMenuItem>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <DropdownMenuLabel className="text-lg font-semibold text-somba-primary mb-3">
                    Tendances
                  </DropdownMenuLabel>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-somba-light cursor-pointer">
                      <Clock className="h-4 w-4 text-green-500" />
                      <span className="text-sm font-medium">Offres limitées</span>
                    </div>
                  </div>
                </div>
              </div>
              <DropdownMenuSeparator className="my-4" />
              <div className="flex items-center justify-center">
                <Button
                  onClick={() => stableNavigate('/articles')}
                  className="w-full bg-somba-accent hover:bg-somba-accent/90"
                >
                  Voir tout le catalogue
                </Button>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Boutiques avec menu déroulant */}
          <ShopNavigation onNavigateToStores={() => stableNavigate('/stores')} />

          {/* Bouton Filtres inspiré d'Amazon */}
          {/* <Button
            variant="outline"
            size="sm"
            onClick={() => stableNavigate('/articles?filters=true')}
            className="ml-4 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
          >
            <Filter className="h-4 w-4 mr-2" />
            Filtres
          </Button> */}
        </nav>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-somba-primary/20 bg-gradient-to-b from-slate-50/50 to-white/50 backdrop-blur-sm">
            {/* Mobile Search moderne */}
            <form onSubmit={handleSearch} className="mb-6">
              <div className="relative">
                {/* Conteneur mobile moderne */}
                <div className="relative flex items-center bg-white rounded-xl border border-gray-200 shadow-sm focus-within:border-somba-accent focus-within:ring-2 focus-within:ring-somba-accent/20 focus-within:shadow-md transition-all duration-200">
                  
                  {/* Icône de recherche mobile */}
                  <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />

                  {/* Champ de saisie mobile moderne */}
                  <Input
                    type="text"
                    placeholder="Rechercher..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 pl-12 pr-12 py-3 border-0 bg-transparent focus:ring-0 focus:outline-none text-base font-medium placeholder-gray-400"
                  />

                  {/* Bouton de recherche mobile moderne */}
                  <button
                    type="submit"
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 bg-somba-accent hover:bg-somba-accent/90 rounded-lg text-white transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-somba-accent/50"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </div>

                {/* Suggestions mobile modernes */}
                {searchQuery.length > 2 && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="p-4">
                      <div className="text-sm font-medium text-somba-primary mb-3">
                        Suggestions pour "{searchQuery}"
                      </div>
                      <div className="space-y-2">
                        <div 
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer transition-colors duration-200"
                          onClick={() => {
                            navigateToSearch(searchQuery.trim());
                            setSearchQuery('');
                          }}
                        >
                          <div className="p-2 rounded-lg bg-blue-100 text-blue-600">
                            <Search className="h-4 w-4" />
                          </div>
                          <span className="text-sm font-medium text-gray-700">{searchQuery} dans tous les produits</span>
                        </div>
                        <div 
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer transition-colors duration-200"
                          onClick={() => {
                            stableNavigate(`/articles?category=Électronique&search=${encodeURIComponent(searchQuery.trim())}`);
                            setSearchQuery('');
                          }}
                        >
                          <div className="p-2 rounded-lg bg-purple-100 text-purple-600">
                            <Smartphone className="h-4 w-4" />
                          </div>
                          <span className="text-sm font-medium text-gray-700">{searchQuery} dans Électronique</span>
                        </div>
                        <div 
                          className="flex items-center gap-3 p-3 rounded-lg hover:bg-somba-light cursor-pointer transition-colors duration-200"
                          onClick={() => {
                            stableNavigate(`/articles?category=Mode&search=${encodeURIComponent(searchQuery.trim())}`);
                            setSearchQuery('');
                          }}
                        >
                          <div className="p-2 rounded-lg bg-pink-100 text-pink-600">
                            <Shirt className="h-4 w-4" />
                          </div>
                          <span className="text-sm font-medium text-gray-700">{searchQuery} dans Mode & Beauté</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </form>

            {/* Mobile Navigation avec catégories */}
            <nav className="space-y-2 mb-4">
              <Link
                to="/"
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-colors ${location.pathname === '/'
                  ? 'bg-somba-accent text-white'
                  : 'text-somba-primary hover:bg-somba-light'
                  }`}
              >
                <Home className="h-5 w-5" />
                <span>Accueil</span>
              </Link>

              {/* Mobile Catalogue avec sous-catégories */}
              <div className="space-y-1">
                <div className="flex items-center justify-between px-3 py-2 text-somba-primary font-medium">
                  <div className="flex items-center space-x-2">
                    <Package className="h-5 w-5" />
                    <span>Catalogue</span>
                  </div>
                </div>
                <div className="ml-6 space-y-1">
                  {productCategories.slice(0, 4).map((category) => (
                    <button
                      key={category.id}
                      onClick={() => {
                        onNavigateToCategory ? onNavigateToCategory(category.id) : navigateToCategory(category.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-colors text-sm text-somba-primary hover:bg-somba-light"
                    >
                      <span>{category.name}</span>
                    </button>
                  ))}
                  <Link
                    to="/articles"
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-colors text-sm text-somba-accent hover:bg-somba-light font-medium"
                  >
                    <span>Voir tout le catalogue →</span>
                  </Link>
                </div>
              </div>

              {/* Mobile Boutiques avec sous-catégories */}
              <div className="space-y-1">
                <div className="flex items-center justify-between px-3 py-2 text-somba-primary font-medium">
                  <div className="flex items-center space-x-2">
                    <Store className="h-5 w-5" />
                    <span>Boutiques</span>
                  </div>
                </div>
                <div className="ml-6 space-y-1">
                  {popularStores.slice(0, 3).map((store) => (
                    <button
                      key={store.id}
                      onClick={() => {
                        stableNavigate(`/shop/${store.id}`);
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-colors text-sm text-somba-primary hover:bg-somba-light"
                    >
                      <span>{store.name}</span>
                      <span className="text-xs text-gray-500">({store.rating}⭐)</span>
                    </button>
                  ))}
                  <Link
                    to="/stores"
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-colors text-sm text-somba-accent hover:bg-somba-light font-medium"
                  >
                    <span>Toutes les boutiques →</span>
                  </Link>
                </div>
              </div>

              {/* Bouton Filtres Mobile */}
              <button
                onClick={() => {
                  stableNavigate('/articles?filters=true');
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-colors text-somba-primary hover:bg-somba-light border border-somba-primary/20"
              >
                <Filter className="h-5 w-5" />
                <span>Filtres & Tri</span>
              </button>
            </nav>

            {/* Mobile User Menu */}
            <div className="border-t border-somba-primary/10 pt-4">
              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center px-3 py-2 space-x-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.avatar ? (user.avatar.startsWith('http') ? user.avatar : `${(import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace('/api', '')}${user.avatar}`) : undefined} alt={user.full_name} />
                      <AvatarFallback className="bg-somba-accent text-white text-sm">
                        {getUserInitials(user.full_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="text-sm font-medium text-somba-primary">{user.full_name}</div>
                      <div className="text-xs text-gray-500">{user.email}</div>
                    </div>
                  </div>

                  {/* Mobile Profile Access */}
                  <Link
                    to="/dashboard"
                    className="w-full flex items-center space-x-2 px-3 py-2 rounded-lg text-left transition-colors text-somba-primary hover:bg-somba-light"
                  >
                    <User className="h-4 w-4" />
                    <span>Mon profil</span>
                  </Link>

                  <Button
                    onClick={handleLogout}
                    variant="outline"
                    className="w-full border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                  >
                    Déconnexion
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <Link to="/login" className="block">
                    <Button
                      variant="outline"
                      className="w-full border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                    >
                      Connexion
                    </Button>
                  </Link>
                  <Link to="/register" className="block">
                    <Button
                      className="w-full bg-somba-accent hover:bg-somba-accent/90"
                    >
                      Inscription
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}