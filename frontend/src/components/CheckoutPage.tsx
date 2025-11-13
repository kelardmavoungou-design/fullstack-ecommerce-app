import React, { useState, useEffect } from "react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { RadioGroup, RadioGroupItem } from "./ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useCart } from "./CartContext";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import {
  CheckCircle,
  CreditCard,
  Smartphone,
  Banknote,
  Loader2,
  Shield,
  Lock,
  Truck,
  User,
  Check,
  Clock,
  LogIn,
  ArrowRight,
  Package
} from "lucide-react";
import cartService from "../services/cartService";
import buyerService from "../services/buyerService";
import { OrderTrackingModal } from "./OrderTrackingModal";
import { CashPaymentModal } from "./CashPaymentModal";

// Checkout Guard Component - Handles authentication check
const CheckoutGuard = ({ children, onNavigateToLogin, onNavigateToRegister }: {
  children: React.ReactNode;
  onNavigateToLogin: () => void;
  onNavigateToRegister: () => void;
}) => {
  const { isAuthenticated, loading } = useAuth();
  const { items, getTotalItems, getTotalPrice } = useCart();
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  useEffect(() => {
    // If user is not authenticated and has items in cart, show auth prompt
    if (!loading && !isAuthenticated && getTotalItems() > 0) {
      setShowAuthPrompt(true);
    } else if (isAuthenticated) {
      setShowAuthPrompt(false);
    }
  }, [isAuthenticated, loading, items]);

  // Show loading while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Loader2 className="animate-spin h-8 w-8 mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Vérification de l'authentification...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show authentication prompt if user is not authenticated
  if (showAuthPrompt && !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">SOMBANGO</h1>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Lock className="h-4 w-4" />
                Authentification requise
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-12 max-w-2xl">
          <Card className="shadow-2xl border-0">
            <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-t-lg">
              <CardTitle className="text-center text-xl flex items-center justify-center gap-2">
                <User className="h-6 w-6" />
                Connexion Requise
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-8 text-center">
              <div className="space-y-4">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                  <User className="h-10 w-10 text-blue-600" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-gray-900">Connectez-vous pour continuer</h2>
                  <p className="text-lg text-gray-600">
                    Vous devez être connecté pour procéder au paiement de votre commande
                  </p>
                </div>

                {/* Cart Summary */}
                <div className="bg-gray-50 p-6 rounded-xl">
                  <h3 className="font-semibold text-gray-900 mb-4">Votre panier</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Articles ({getTotalItems()})</span>
                      <span className="font-medium">{getTotalItems()} article{getTotalItems() > 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span className="text-blue-600">{new Intl.NumberFormat('fr-FR').format(getTotalPrice())} F CFA</span>
                    </div>
                  </div>
                </div>

                {/* Benefits */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <Shield className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-900">Paiement sécurisé</p>
                    <p className="text-xs text-gray-600">Données protégées</p>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <Truck className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-900">Livraison rapide</p>
                    <p className="text-xs text-gray-600">2-3 jours ouvrables</p>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <CheckCircle className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-900">Suivi commande</p>
                    <p className="text-xs text-gray-600">En temps réel</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <button
                  onClick={onNavigateToLogin}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-4 px-6 rounded-lg font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <LogIn className="h-5 w-5" />
                  Se connecter
                  <ArrowRight className="h-5 w-5" />
                </button>

                <div className="text-center">
                  <p className="text-gray-600 mb-2">Pas encore de compte ?</p>
                  <button
                    onClick={onNavigateToRegister}
                    className="text-blue-600 hover:text-blue-700 font-medium hover:underline"
                  >
                    Créer un compte
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // If authenticated, show the checkout
  return <>{children}</>;
};

interface CheckoutPageProps {
  onNavigateHome: () => void;
  onNavigateToLogin?: () => void;
  onNavigateToRegister?: () => void;
}

export function CheckoutPage({ onNavigateHome, onNavigateToLogin, onNavigateToRegister }: CheckoutPageProps) {
  const { items, getTotalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const [step, setStep] = useState('form'); // 'form', 'confirmation', 'success'
  const [loading, setLoading] = useState(false);
  const [cartId, setCartId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    full_name: user?.full_name || "",
    quartier: "",
    city: "",
    arrondissement: "",
    district: "",
    address: "",
    paymentMethod: "",
    phone_number: ""
  });

  const [congoCities, setCongoCities] = useState<string[]>([]);
  const [congoDistricts, setCongoDistricts] = useState<string[]>([
    'Gombe', 'Limete', 'Kasa-Vubu', 'Ngaliema', 'Kalamu',
    'Centre Ville', 'Bandale', 'Matete', 'Lemba', 'Makala',
    'Kintambo', 'Ngiri-Ngiri', 'Barumbu', 'Kinshasa',
    'Lubumbashi', 'Kolwezi', 'Likasi', 'Kipushi', 'Kasumbalesa'
  ]);

  // Structure des arrondissements et quartiers pour les villes du Congo
  const congoArrondissementsData = {
    'Brazzaville': {
      'Makélékélé': [
        'Plateau', 'Moungali', 'Poto-Poto', 'Centre-Ville', 'Bas de Poto-Poto'
      ],
      'Bacongo': [
        'Bacongo Centre', 'Bacongo Manga', 'Bacongo Moukondo', 'Bacongo Poto-Poto'
      ],
      'Poto-Poto': [
        'Poto-Poto Centre', 'Marché Total', 'Plateau des 15 ans', 'Moukondo'
      ],
      'Moungali': [
        'Anciens combattants', 'Plateau des 15 ans', 'Dix Maisons', 'CEG de la paix',
        'Marché 10 Francs', 'CEG Matsoua', 'Moukondo', 'La Poudrière'
      ],
      'Ouenzé': [
        'Ouenzé Centre', 'Ouenzé Moukondo', 'Ouenzé Plateau', 'Marché Ouenzé'
      ],
      'Talangaï': [
        'Talangaï Centre', 'Talangaï Moukondo', 'Talangaï Plateau'
      ],
      'M\'filou': [
        'M\'filou Centre', 'M\'filou Moukondo', 'M\'filou Plateau'
      ],
      'Madibou': [
        'Madibou Centre', 'Madibou Moukondo', 'Madibou Plateau'
      ],
      'Djiri': [
        'Mikalou Madzouna', 'Jacques Opangault', 'Matari', 'Nkombo',
        'Itatolo', 'Impoh Manianga', 'Makabandilou'
      ]
    },
    'Pointe-Noire': {
      'E.P. Lumumba': [
        'Central Station', 'Franco Anselmi Stadium', 'KM 4 CFCO Workshops', 
        'CEG February 5, 1979', 'Saint-Pierre', 'Air Base', 'Sic Tchitchelle',
        'Central step', 'Great mosque', 'Youth hostel', 'Joy of Congo',
        'CEG Kwame Nkrumah', 'X-oil Station', 'Golden Wand', 'Mbemba costs dearly',
        'Mpita remand center', 'Mpita Factory', 'Tchimbamba aviation', 'Tchimbamba March'
      ],
      'Loandjili': [
        'Loandjili Centre', 'Loandjili Port', 'Loandjili Marché', 'Loandjili Plateau',
        'Loandjili Nord', 'Loandjili Sud', 'Loandjili Est', 'Loandjili Ouest'
      ],
      'Mongo-MPoukou': [
        'Mongo Centre', 'MPoukou Centre', 'Mongo Marché', 'MPoukou Marché',
        'Mongo Plateau', 'MPoukou Plateau', 'Mongo Port', 'MPoukou Port'
      ],
      'Mvou-Mvou': [
        'AGIP Base Range', 'Saint Christopher Church', 'Mvoumvou Walk',
        'Municipal stadium', 'Same thing', 'Hotel la Pontenegrine',
        'Sainte Bernadette Church', 'Rex District', 'Kimbanguist Church',
        'Ndende Niengo School', 'CNSS Foucks'
      ],
      'Ngoyo': [
        'Ngoyo Centre', 'Ngoyo Port', 'Ngoyo Marché', 'Ngoyo Plateau',
        'Ngoyo Nord', 'Ngoyo Sud', 'Ngoyo Est', 'Ngoyo Ouest'
      ],
      'Tié-Tié': [
        'Tié-Tié Centre', 'Tié-Tié Port', 'Tié-Tié Marché', 'Tié-Tié Plateau',
        'Tié-Tié Nord', 'Tié-Tié Sud', 'Tié-Tié Est', 'Tié-Tié Ouest'
      ]
    }
  };

  // Structure des commissions de livraison par quartier
  const deliveryCommissions = {
    'Brazzaville': {
      // Quartiers proches - 1000 FCFA
      'proche': [
        'Plateau', 'Moungali', 'Poto-Poto', 'Centre-Ville', 'Bas de Poto-Poto',
        'Bacongo Centre', 'Bacongo Manga', 'Poto-Poto Centre', 'Marché Total',
        'Plateau des 15 ans', 'Moukondo', 'Anciens combattants', 'Dix Maisons',
        'CEG de la paix', 'Marché 10 Francs', 'CEG Matsoua', 'La Poudrière',
        'Ouenzé Centre', 'Ouenzé Moukondo', 'Ouenzé Plateau', 'Marché Ouenzé',
        'Talangaï Centre', 'M\'filou Centre', 'Madibou Centre'
      ],
      // Quartiers éloignés - 1500 FCFA
      'eloigne': [
        'Bacongo Moukondo', 'Bacongo Poto-Poto', 'Talangaï Moukondo', 'Talangaï Plateau',
        'M\'filou Moukondo', 'M\'filou Plateau', 'Madibou Moukondo', 'Madibou Plateau',
        'Mikalou Madzouna', 'Jacques Opangault', 'Matari', 'Nkombo',
        'Itatolo', 'Impoh Manianga', 'Makabandilou'
      ]
    },
    'Pointe-Noire': {
      // Quartiers proches - 1000 FCFA (centre-ville et zones accessibles)
      'proche': [
        'Central Station', 'Franco Anselmi Stadium', 'CEG February 5, 1979', 'Saint-Pierre',
        'Central step', 'Great mosque', 'Youth hostel', 'Joy of Congo',
        'Loandjili Centre', 'Loandjili Port', 'Loandjili Marché', 'Loandjili Plateau',
        'Mongo Centre', 'MPoukou Centre', 'Mongo Marché', 'MPoukou Marché',
        'Mongo Plateau', 'MPoukou Plateau', 'Mongo Port', 'MPoukou Port',
        'AGIP Base Range', 'Saint Christopher Church', 'Mvoumvou Walk',
        'Municipal stadium', 'Hotel la Pontenegrine', 'Sainte Bernadette Church',
        'Rex District', 'Kimbanguist Church', 'Ndende Niengo School', 'CNSS Foucks',
        'Ngoyo Centre', 'Ngoyo Port', 'Ngoyo Marché', 'Ngoyo Plateau',
        'Tié-Tié Centre', 'Tié-Tié Port', 'Tié-Tié Marché', 'Tié-Tié Plateau'
      ],
      // Quartiers éloignés - 1500 FCFA (périphérie et zones industrielles)
      'eloigne': [
        'KM 4 CFCO Workshops', 'Air Base', 'Sic Tchitchelle', 'CEG Kwame Nkrumah',
        'X-oil Station', 'Golden Wand', 'Mbemba costs dearly', 'Mpita remand center',
        'Mpita Factory', 'Tchimbamba aviation', 'Tchimbamba March',
        'Loandjili Nord', 'Loandjili Sud', 'Loandjili Est', 'Loandjili Ouest',
        'Ngoyo Nord', 'Ngoyo Sud', 'Ngoyo Est', 'Ngoyo Ouest',
        'Tié-Tié Nord', 'Tié-Tié Sud', 'Tié-Tié Est', 'Tié-Tié Ouest'
      ]
    }
  };

  const [congoArrondissements, setCongoArrondissements] = useState<string[]>([]);

  const [addresses, setAddresses] = useState<any[]>([]);

  const [orderCode, setOrderCode] = useState("");
  const [showOrderTracking, setShowOrderTracking] = useState(false);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [showCashPayment, setShowCashPayment] = useState(false);
  const [cashPaymentData, setCashPaymentData] = useState<{
    orderId: string;
    orderNumber: string;
    totalAmount: number;
    shippingAddress: string;
    deliveryCode?: string; // Code de validation fourni par le backend
  } | null>(null);

  const [pendingOrderData, setPendingOrderData] = useState<any>(null);

  const total = getTotalPrice();
  const formatPrice = (price: number): string => {
    // S'assurer que le prix est un nombre
    const numPrice = typeof price === 'string' ? parseFloat(String(price).replace(/[^\d.,]/g, '').replace(',', '.')) : price;
    
    // Normaliser le prix : convertir en entier si les décimales sont nulles (.00)
    // Utiliser une tolérance pour les erreurs de précision flottante
    const normalizedPrice = Math.abs(numPrice % 1) < 0.001 ? Math.round(numPrice) : numPrice;
    
    // Formater le prix sans décimales pour les nombres entiers
    const formatted = Number.isInteger(normalizedPrice)
      ? normalizedPrice.toLocaleString('fr-FR', { maximumFractionDigits: 0, useGrouping: true })
      : normalizedPrice.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: true });
    
    // Retirer explicitement les ",00" à la fin si présents
    const cleaned = formatted.replace(/[,.]00$/, '');
    return cleaned + ' F CFA';
  };

  // Fonction pour calculer la commission de livraison
  const getDeliveryCommission = (): number => {
    if (!formData.city || !formData.quartier) {
      return 0;
    }

    const cityCommissions = deliveryCommissions[formData.city as keyof typeof deliveryCommissions];
    if (!cityCommissions) {
      return 0; // Pas de commission pour les villes sans données
    }

    // Vérifier si le quartier est dans la liste des quartiers proches
    if (cityCommissions.proche.includes(formData.quartier)) {
      return 1000; // 1000 FCFA pour les quartiers proches
    }
    
    // Vérifier si le quartier est dans la liste des quartiers éloignés
    if (cityCommissions.eloigne.includes(formData.quartier)) {
      return 1500; // 1500 FCFA pour les quartiers éloignés
    }

    // Par défaut, si le quartier n'est pas trouvé, pas de commission
    return 0;
  };

  // Total avec commission de livraison
  const totalWithDelivery = total + getDeliveryCommission();

  // Fonction pour déterminer le type de quartier
  const getQuartierType = (): string => {
    if (!formData.city || !formData.quartier) {
      return '';
    }

    const cityCommissions = deliveryCommissions[formData.city as keyof typeof deliveryCommissions];
    if (!cityCommissions) {
      return '';
    }

    if (cityCommissions.proche.includes(formData.quartier)) {
      return 'proche';
    }
    
    if (cityCommissions.eloigne.includes(formData.quartier)) {
      return 'eloigne';
    }

    return '';
  };

  // Load Congo cities
  const loadCongoCities = async () => {
    try {
      const response = await fetch('http://localhost:4000/api/congo/cities');
      if (response.ok) {
        const data = await response.json();
        const cities = data.cities || [];
        setCongoCities(cities);
        console.log('Congo cities loaded:', cities);
        
        // Vérifier si Brazzaville est dans la liste
        if (cities.includes('Brazzaville')) {
          console.log('✅ Brazzaville found in cities list');
        } else {
          console.log('❌ Brazzaville NOT found in cities list');
          console.log('Available cities:', cities);
        }
      } else {
        console.error('Failed to load Congo cities:', response.status);
        // Set default cities as fallback
        const fallbackCities = ['Brazzaville', 'Kinshasa', 'Lubumbashi', 'Mbuji-Mayi', 'Kisangani', 'Kananga'];
        setCongoCities(fallbackCities);
        console.log('Using fallback cities:', fallbackCities);
      }
    } catch (error) {
      console.error('Error loading Congo cities:', error);
      // Set default cities as fallback
      const fallbackCities = ['Brazzaville', 'Kinshasa', 'Lubumbashi', 'Mbuji-Mayi', 'Kisangani', 'Kananga'];
      setCongoCities(fallbackCities);
      console.log('Using fallback cities:', fallbackCities);
    }
  };

  // Load Congo districts for a specific city
  const loadCongoDistricts = async (city: string) => {
    try {
      const response = await fetch(`http://localhost:4000/api/congo/cities/${encodeURIComponent(city)}/districts`);
      if (response.ok) {
        const data = await response.json();
        setCongoDistricts(data.districts);
      }
    } catch (error) {
      console.error('Error loading Congo districts:', error);
    }
  };

  // Load arrondissements for cities with arrondissements (Brazzaville, Pointe-Noire)
  const loadCityArrondissements = () => {
    console.log('Loading arrondissements for city:', formData.city);
    const cityData = congoArrondissementsData[formData.city as keyof typeof congoArrondissementsData];
    
    if (cityData) {
      const arrondissements = Object.keys(cityData);
      console.log(`${formData.city} arrondissements:`, arrondissements);
      setCongoArrondissements(arrondissements);
    } else {
      console.log('City has no arrondissements, clearing arrondissements');
      setCongoArrondissements([]);
    }
  };

  // Load all Congo districts (for display in dropdown)
  const loadAllCongoDistricts = async () => {
    try {
      console.log('Loading all Congo districts...');
      // Load districts from a default city (e.g., Kinshasa) to get all districts
      const response = await fetch('http://localhost:4000/api/congo/cities/Kinshasa/districts');
      if (response.ok) {
        const data = await response.json();
        const districts = data.districts || [];
        console.log('Congo districts loaded from API:', districts);
        setCongoDistricts(districts);
      } else {
        console.error('Failed to load Congo districts:', response.status);
        // Fallback: try another major city
        const fallbackResponse = await fetch('http://localhost:4000/api/congo/cities/Lubumbashi/districts');
        if (fallbackResponse.ok) {
          const data = await fallbackResponse.json();
          const districts = data.districts || [];
          console.log('Congo districts loaded from fallback:', districts);
          setCongoDistricts(districts);
        } else {
          console.error('Fallback also failed');
        }
      }
    } catch (error) {
      console.error('Error loading all Congo districts:', error);
    }
    // Always ensure we have some districts (fallback is already set in useState)
  };

  // Default navigation functions if not provided
  const handleNavigateToLogin = onNavigateToLogin || (() => {
    // Default behavior - you can customize this
    window.location.href = '/login';
  });

  const handleNavigateToRegister = onNavigateToRegister || (() => {
    // Default behavior - you can customize this
    window.location.href = '/register';
  });

  // Get cart ID on component mount
  React.useEffect(() => {
    const getCartId = async () => {
      try {
        const response = await cartService.getCart();
        if (response.success && response.data) {
          if (response.data.cartId) {
            setCartId(response.data.cartId);
          } else {
            console.warn('Cart ID not found in API response');
            setCartId(null);
          }
        } else {
          console.warn('No cart data received from API');
          setCartId(null);
        }
      } catch (error) {
        console.error('Error getting cart:', error);
        toast.error('Erreur lors du chargement du panier');
      }
    };

    if (user) {
      getCartId();
    }
  }, [user]);

  // Load buyer addresses
  React.useEffect(() => {
    const loadAddresses = async () => {
      try {
        const response = await buyerService.getAddresses();
        if (response.success && response.data) {
          setAddresses(response.data);
        } else {
          setAddresses([]);
        }
      } catch (error) {
        console.error('Error loading addresses:', error);
        setAddresses([]);
      }
    };

    if (user) {
      loadAddresses();
    }
  }, [user]);

  // Load Congo cities on component mount
  React.useEffect(() => {
    loadCongoCities();
  }, []);

  // Load Congo districts on component mount (show all districts regardless of city)
  React.useEffect(() => {
    loadAllCongoDistricts();
  }, []);

  // Debug: Log Congo districts when they change
  React.useEffect(() => {
    console.log('Congo districts state updated:', congoDistricts);
    console.log('Congo districts count:', congoDistricts.length);
  }, [congoDistricts]);

  // Ensure Congo districts are always available
  React.useEffect(() => {
    if (congoDistricts.length === 0) {
      console.log('No Congo districts loaded, setting fallback districts');
      setCongoDistricts([
        'Gombe', 'Limete', 'Kasa-Vubu', 'Ngaliema', 'Kalamu',
        'Centre Ville', 'Bandale', 'Matete', 'Lemba', 'Makala',
        'Kintambo', 'Ngiri-Ngiri', 'Barumbu', 'Kinshasa',
        'Lubumbashi', 'Kolwezi', 'Likasi', 'Kipushi', 'Kasumbalesa',
        'Mbuji-Mayi', 'Kisangani', 'Kananga', 'Bukavu', 'Goma'
      ]);
    }
  }, []);

  // Load districts when city changes (for Congo cities) - for specific city districts
  React.useEffect(() => {
    if (formData.city && congoCities.includes(formData.city)) {
      loadCongoDistricts(formData.city);
    }
  }, [formData.city, congoCities]);

  // Load arrondissements when city changes
  React.useEffect(() => {
    loadCityArrondissements();
  }, [formData.city]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => {
      const newData = { ...prev, [field]: value };
      
      // Si on change la ville, on réinitialise l'arrondissement et le quartier
      if (field === 'city') {
        newData.arrondissement = '';
        newData.quartier = '';
      }
      
      // Si on change l'arrondissement, on réinitialise le quartier
      if (field === 'arrondissement') {
        newData.quartier = '';
      }
      
      return newData;
    });
  };


  const generateOrderCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = 'SOMBAGO-';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();

    if (!formData.paymentMethod) {
      toast.error("Veuillez sélectionner un moyen de paiement");
      return;
    }

    if (!formData.full_name || !formData.city || !formData.address) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    // Si la ville a des arrondissements (Brazzaville, Pointe-Noire), l'arrondissement et le quartier sont requis
    const cityHasArrondissements = congoArrondissementsData[formData.city as keyof typeof congoArrondissementsData];
    if (cityHasArrondissements) {
      if (!formData.arrondissement) {
        toast.error("Veuillez sélectionner un arrondissement");
        return;
      }
      if (!formData.quartier) {
        toast.error("Veuillez sélectionner un quartier");
        return;
      }
    } else {
      // Pour les autres villes, le quartier est requis
      if (!formData.quartier) {
        toast.error("Veuillez sélectionner un quartier");
        return;
      }
    }

    // Prepare order data for confirmation
    const orderData = {
      full_name: formData.full_name,
      city: formData.city,
      quartier: formData.quartier,
      arrondissement: formData.arrondissement,
      address: formData.address,
      paymentMethod: formData.paymentMethod,
      phone_number: formData.phone_number
    };

    setPendingOrderData(orderData);
    setStep('confirmation');
  };

  const handleOrderConfirmation = async () => {
    if (!pendingOrderData) return;

    setLoading(true);

    try {
      let shippingAddress = '';
      const cityHasArrondissements = congoArrondissementsData[pendingOrderData.city as keyof typeof congoArrondissementsData];
      if (cityHasArrondissements) {
        shippingAddress = `${pendingOrderData.quartier}, ${pendingOrderData.arrondissement}, ${pendingOrderData.city}`;
      } else {
        shippingAddress = `${pendingOrderData.quartier}, ${pendingOrderData.city}${pendingOrderData.district ? `, ${pendingOrderData.district}` : ''}`;
      }
      console.log('Order shipping address:', shippingAddress);

      if (!cartId) {
        console.error('Cart ID is missing:', { cartId, user: !!user });
        toast.error("Erreur: ID du panier manquant. Veuillez réessayer.");
        return;
      }

      const orderData = {
        cartId,
        paymentMethod: pendingOrderData.paymentMethod === 'espece' ? 'cash_on_delivery' as const :
                      pendingOrderData.paymentMethod === 'mobile-money' ? 'mobile_money' as const :
                      pendingOrderData.paymentMethod === 'airtel-money' ? 'airtel_money' as const :
                      pendingOrderData.paymentMethod === 'stripe' ? 'stripe' as const : 'mobile_money' as const,
        shippingAddress,
        deliveryCommission: getDeliveryCommission()
      };

      console.log('Creating order with data:', {
        cartId,
        paymentMethod: orderData.paymentMethod,
        shippingAddress,
        deliveryCommission: getDeliveryCommission(),
        totalWithCommission: totalWithDelivery,
        pendingOrderData
      });

      console.log('Creating order with data:', orderData);
      const orderResponse = await cartService.createOrder(orderData);
      console.log('Order response:', orderResponse);

      if (!orderResponse.success) {
        console.error('Order creation failed:', orderResponse.error);
        toast.error(orderResponse.error || "Erreur lors de la création de la commande");
        return;
      }

      const orderIds = orderResponse.data?.orderIds;
      console.log('Order IDs received:', orderIds);

      if (!orderIds || orderIds.length === 0) {
        console.error('No order IDs in response:', orderResponse.data);
        toast.error("Erreur: Aucun ID de commande reçu");
        return;
      }

      // Save address information for future use
      try {
        const addressData = {
          full_name: pendingOrderData.full_name,
          phone: pendingOrderData.phone_number || undefined, // Only include if available
          city: pendingOrderData.city,
          district: pendingOrderData.quartier, // quartier is the district
          street_address: pendingOrderData.address || pendingOrderData.quartier, // address is the detailed address
          additional_info: '',
          is_default: false
        };
        console.log('Saving address data:', addressData);

        await buyerService.addAddress(addressData);
        console.log('Address saved successfully');
      } catch (addressError) {
        console.error('Error saving address:', addressError);
        // Don't show error to user for address saving failures - it's not critical
      }

      setOrderCode(generateOrderCode());

      if (pendingOrderData.paymentMethod === "espece") {
        // Message de succès
        toast.success("Commande créée avec succès !");
        clearCart(true);

        // For cash on delivery, show SOMBAGO QR code and validation code interface
        console.log('Cash on delivery order created, showing SOMBAGO payment interface with order IDs:', orderIds);
        console.log('Delivery code from backend:', orderResponse.data?.deliveryCode);
        if (orderIds && orderIds.length > 0) {
          const newOrderId = orderIds[0].toString();
          const orderNumber = `CMD-${newOrderId}`;
          let shippingAddress = '';
          const cityHasArrondissements = congoArrondissementsData[pendingOrderData.city as keyof typeof congoArrondissementsData];
          if (cityHasArrondissements) {
            shippingAddress = `${pendingOrderData.quartier}, ${pendingOrderData.arrondissement}, ${pendingOrderData.city}`;
          } else {
            shippingAddress = `${pendingOrderData.quartier}, ${pendingOrderData.city}${pendingOrderData.district ? `, ${pendingOrderData.district}` : ''}`;
          }

          setCashPaymentData({
            orderId: newOrderId,
            orderNumber,
            totalAmount: totalWithDelivery,
            shippingAddress,
            deliveryCode: orderResponse.data?.deliveryCode // Passer le code reçu du backend
          });
          setShowCashPayment(true);
        } else {
          console.error('No order IDs received for cash on delivery');
          toast.error("Erreur: Aucun ID de commande reçu");
        }

      } else if (pendingOrderData.paymentMethod === "stripe") {
        toast.success("Redirection vers Stripe...");
        // Here you would integrate with Stripe payment processing
        setTimeout(() => {
          toast.info("Stripe sera bientôt disponible");
        }, 1000);
      } else if (pendingOrderData.paymentMethod === "airtel-money" || pendingOrderData.paymentMethod === "mobile-money") {
        toast.success("Demande de paiement envoyée !");
        toast.info("Vous recevrez une notification sur votre téléphone");
        clearCart(true);
        setStep('success');
      } else {
        toast.error("Méthode de paiement non disponible pour le moment");
      }
    } catch (error) {
      console.error('Erreur lors de la commande:', error);
      toast.error("Une erreur s'est produite lors de la commande");
    } finally {
      setLoading(false);
      setPendingOrderData(null);
    }
  };

  // Helper functions for confirmation page
  const getPaymentMethodLabel = (method: string) => {
    switch (method) {
      case 'stripe': return 'Carte bancaire';
      case 'mobile-money': return 'MTN Mobile Money';
      case 'airtel-money': return 'Airtel Money';
      case 'espece': return 'Paiement à la livraison';
      case 'cash_on_delivery': return 'Paiement à la livraison';
      default: return method;
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'stripe': return <CreditCard className="h-5 w-5" />;
      case 'mobile-money':
      case 'airtel-money': return <Smartphone className="h-5 w-5" />;
      case 'espece':
      case 'cash_on_delivery': return <Banknote className="h-5 w-5" />;
      default: return <CreditCard className="h-5 w-5" />;
    }
  };

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-900">SOMBANGO</h1>
              <div className="flex items-center gap-2 text-sm text-green-600">
                <CheckCircle className="h-4 w-4" />
                Paiement réussi
              </div>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 py-12 max-w-2xl">
          <Card className="shadow-2xl border-0">
            <CardHeader className="bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-t-lg">
              <CardTitle className="text-center text-xl flex items-center justify-center gap-2">
                <CheckCircle className="h-6 w-6" />
                COMMANDE RÉUSSIE
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-8 text-center">
              <div className="space-y-6">
                <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="h-12 w-12 text-green-600" />
                </div>

                <div className="space-y-2">
                  <h2 className="text-3xl font-bold text-gray-900">Paiement Confirmé !</h2>
                  <p className="text-lg text-gray-600">
                    Votre commande a été traitée avec succès
                  </p>
                </div>

                {orderCode && (
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-xl border border-blue-200">
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-blue-900">Numéro de commande</p>
                      <p className="text-2xl font-mono font-bold text-blue-700 bg-white p-4 rounded-lg border-2 border-blue-300">
                        {orderCode}
                      </p>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <Truck className="h-8 w-8 text-green-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-900">Livraison</p>
                    <p className="text-xs text-gray-600">2-3 jours ouvrables</p>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <CheckCircle className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-900">Suivi commande</p>
                    <p className="text-xs text-gray-600">Disponible dans votre compte</p>
                  </div>

                  <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-100">
                    <Clock className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                    <p className="text-sm font-medium text-gray-900">Support</p>
                    <p className="text-xs text-gray-600">Assistance disponible</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={onNavigateHome}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-4 px-6 rounded-lg font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <CheckCircle className="h-5 w-5" />
                  Continuer mes achats
                </button>
                <p className="text-sm text-gray-500">
                  Un email de confirmation a été envoyé à votre adresse
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Confirmation Page - Full page view
  if (step === 'confirmation' && pendingOrderData) {
    return (
      <CheckoutGuard
        onNavigateToLogin={handleNavigateToLogin}
        onNavigateToRegister={handleNavigateToRegister}
      >
        <div className="min-h-screen bg-gray-50">
          {/* Header simplifié style Amazon */}
          <div className="bg-white border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-end py-4">
                <div className="flex items-center space-x-6 text-sm text-gray-600">
                  <div className="flex items-center space-x-1">
                    <Lock className="h-4 w-4" />
                    <span>Paiement sécurisé</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Shield className="h-4 w-4" />
                    <span>SSL protégé</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Progress Indicator style Amazon */}
          <div className="bg-white border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex items-center justify-center space-x-8">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <Check className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-sm font-medium text-green-600">Panier</span>
                </div>
                <div className="w-16 h-0.5 bg-green-500"></div>
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <Check className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-sm font-medium text-green-600">Paiement</span>
                </div>
                <div className="w-16 h-0.5 bg-green-500"></div>
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-white">3</span>
                  </div>
                  <span className="text-sm font-medium text-green-600">Confirmation</span>
                </div>
              </div>
            </div>
          </div>

          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Main Confirmation Card */}
            <Card className="shadow-lg border-0">
              <CardHeader className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
                <CardTitle className="text-center text-2xl flex items-center justify-center gap-3">
                  <CheckCircle className="h-7 w-7" />
                  Confirmation de commande
                </CardTitle>
              </CardHeader>

              <CardContent className="p-8 space-y-6">
                {/* Customer Information */}
                <div className="bg-gray-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-lg">
                    <User className="h-5 w-5" />
                    Informations client
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600">Nom complet:</span>
                      <span className="font-medium text-gray-900">{pendingOrderData.full_name}</span>
                    </div>
                    {pendingOrderData.phone_number && (
                      <div className="flex justify-between items-center">
                        <span className="text-gray-600">Téléphone:</span>
                        <span className="font-medium text-gray-900">{pendingOrderData.phone_number}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Delivery Address */}
                <div className="bg-gray-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-lg">
                    <Truck className="h-5 w-5" />
                    Adresse de livraison
                  </h3>
                  <div className="text-gray-700">
                    <p className="font-medium">{pendingOrderData.quartier}, {pendingOrderData.arrondissement && `${pendingOrderData.arrondissement}, `}{pendingOrderData.city}</p>
                    {pendingOrderData.address && (
                      <p className="mt-2 text-gray-600">{pendingOrderData.address}</p>
                    )}
                  </div>
                </div>

                {/* Order Items */}
                <div className="bg-gray-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-lg">
                    <Package className="h-5 w-5" />
                    Articles commandés ({items.length})
                  </h3>
                  <div className="space-y-4">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between bg-white p-4 rounded-lg border border-gray-200">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                            <Package className="h-6 w-6 text-gray-600" />
                          </div>
                          <div>
                            <p className="font-medium text-gray-900">{item.name}</p>
                            <p className="text-sm text-gray-600">Quantité: {item.quantity}</p>
                          </div>
                        </div>
                        <span className="font-semibold text-gray-900">{formatPrice(item.unitPrice * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Payment Method */}
                <div className="bg-gray-50 p-6 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-lg">
                    {getPaymentMethodIcon(pendingOrderData.paymentMethod)}
                    Mode de paiement
                  </h3>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">{getPaymentMethodLabel(pendingOrderData.paymentMethod)}</span>
                  </div>
                  {(pendingOrderData.paymentMethod === 'espece' || pendingOrderData.paymentMethod === 'cash_on_delivery') && (
                    <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <Banknote className="h-5 w-5 text-green-700" />
                        <span className="font-medium text-green-800">Paiement à la livraison</span>
                      </div>
                      <p className="text-sm text-green-700">Vous paierez en espèces lors de la réception de votre commande.</p>
                    </div>
                  )}
                </div>

                {/* Order Summary */}
                <div className="bg-blue-50 p-6 rounded-lg border-2 border-blue-200">
                  <h3 className="font-semibold text-gray-900 mb-4 text-lg">Récapitulatif</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-700">Sous-total:</span>
                      <span className="font-medium text-gray-900">{formatPrice(total)}</span>
                    </div>
                    {getDeliveryCommission() > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-700">Commission de livraison:</span>
                        <span className="font-medium text-orange-600">{formatPrice(getDeliveryCommission())}</span>
                      </div>
                    )}
                    <div className="border-t-2 border-blue-300 pt-3 mt-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xl font-bold text-gray-900">Total:</span>
                        <span className="text-2xl font-bold text-blue-600">{formatPrice(totalWithDelivery)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Delivery Information */}
                <div className="bg-orange-50 p-6 rounded-lg border border-orange-200">
                  <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2 text-lg">
                    <Truck className="h-5 w-5 text-orange-600" />
                    Informations de livraison
                  </h3>
                  <div className="space-y-3 text-gray-700">
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-orange-600" />
                      <span>Délai de livraison: 2-3 jours ouvrables</span>
                    </div>
                    <p className="text-sm">Vous serez notifié par SMS et email du suivi de votre commande.</p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4 pt-6">
                  <button
                    onClick={() => setStep('form')}
                    className="flex-1 py-4 px-6 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold text-lg hover:bg-gray-50 transition-all duration-200"
                    disabled={loading}
                  >
                    Modifier la commande
                  </button>
                  <button
                    onClick={handleOrderConfirmation}
                    className="flex-1 bg-somba-primary from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white py-4 px-6 rounded-lg font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-3"
                    disabled={loading}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="animate-spin h-5 w-5" />
                        <span>Traitement...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-5 w-5" />
                        <span>Confirmer la commande</span>
                      </>
                    )}
                  </button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </CheckoutGuard>
    );
  }

  return (
    <CheckoutGuard
      onNavigateToLogin={handleNavigateToLogin}
      onNavigateToRegister={handleNavigateToRegister}
    >
      <div className="min-h-screen bg-gray-50">
        {/* Header simplifié style Amazon */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-end py-4">
              <div className="flex items-center space-x-6 text-sm text-gray-600">
                <div className="flex items-center space-x-1">
                  <Lock className="h-4 w-4" />
                  <span>Paiement sécurisé</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Shield className="h-4 w-4" />
                  <span>SSL protégé</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Indicator style Amazon */}
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-center space-x-8">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="h-3 w-3 text-white" />
                </div>
                <span className="text-sm font-medium text-green-600">Panier</span>
              </div>
              <div className={`w-16 h-0.5 ${step === 'confirmation' || step === 'success' ? 'bg-green-500' : 'bg-green-500'}`}></div>
              <div className="flex items-center space-x-2">
                <div className={`w-6 h-6 ${step === 'confirmation' || step === 'success' ? 'bg-green-500' : 'bg-green-500'} rounded-full flex items-center justify-center`}>
                  {step === 'confirmation' || step === 'success' ? (
                    <Check className="h-3 w-3 text-white" />
                  ) : (
                    <span className="text-xs font-bold text-white">2</span>
                  )}
                </div>
                <span className={`text-sm font-medium ${step === 'confirmation' || step === 'success' ? 'text-green-600' : 'text-green-600'}`}>Paiement</span>
              </div>
              <div className={`w-16 h-0.5 ${step === 'confirmation' || step === 'success' ? 'bg-green-500' : 'bg-gray-300'}`}></div>
              <div className="flex items-center space-x-2">
                <div className={`w-6 h-6 ${step === 'confirmation' || step === 'success' ? 'bg-green-500' : 'bg-gray-300'} rounded-full flex items-center justify-center`}>
                  {step === 'confirmation' || step === 'success' ? (
                    step === 'success' ? (
                      <Check className="h-3 w-3 text-white" />
                    ) : (
                      <span className="text-xs font-bold text-white">3</span>
                    )
                  ) : (
                    <span className="text-xs font-bold text-gray-500">3</span>
                  )}
                </div>
                <span className={`text-sm font-medium ${step === 'confirmation' || step === 'success' ? 'text-green-600' : 'text-gray-500'}`}>Confirmation</span>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Checkout Form */}
            <div className="lg:col-span-2 space-y-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Section 1: Adresse de livraison */}
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <h2 className="text-lg font-medium text-gray-900">Adresse de livraison</h2>
                  </div>
                  <div className="p-6 space-y-4">
                    {/* Nom complet */}
                    <div className="space-y-2">
                      <Label htmlFor="full_name" className="text-sm font-medium text-gray-700">Nom complet</Label>
                      <Input
                        id="full_name"
                        value={formData.full_name}
                        onChange={(e) => handleInputChange('full_name', e.target.value)}
                        placeholder="Votre nom complet"
                        className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        required
                      />
                    </div>

                    {/* Adresse - Layout avec arrondissements pour Brazzaville */}
                    <div className="space-y-4">
                      {/* Ville */}
                      <div className="space-y-2">
                        <Label htmlFor="city" className="text-sm font-medium text-gray-700">Ville</Label>
                        <Select value={formData.city} onValueChange={(value) => handleInputChange('city', value)}>
                          <SelectTrigger className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                            <SelectValue placeholder="Sélectionnez une ville" />
                          </SelectTrigger>
                          <SelectContent>
                            {(() => {
                              // Combiner les villes sauvegardées et les villes du Congo, en évitant les doublons
                              const savedCities = addresses.length > 0 ? Array.from(new Set(addresses.map(addr => addr.city))) : [];
                              
                              return (
                                <>
                                  {savedCities.length > 0 && (
                                    <>
                                      <div className="px-2 py-1.5 text-sm font-semibold text-gray-700 border-b">
                                        Villes sauvegardées
                                      </div>
                                      {savedCities.map((city) => (
                                        <SelectItem key={`saved-${city}`} value={city}>
                                          {city}
                                        </SelectItem>
                                      ))}
                                      <div className="border-t my-1"></div>
                                    </>
                                  )}
                                  <div className="px-2 py-1.5 text-sm font-semibold text-gray-700 border-b">
                                    Villes du Congo
                                  </div>
                                  {congoCities.filter(city => !savedCities.includes(city)).map((city) => (
                                    <SelectItem key={`congo-${city}`} value={city}>
                                      {city}
                                    </SelectItem>
                                  ))}
                                </>
                              );
                            })()}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Arrondissement - affiché pour les villes avec arrondissements */}
                      {(() => {
                        const cityHasArrondissements = congoArrondissementsData[formData.city as keyof typeof congoArrondissementsData];
                        console.log('Debug arrondissement field:', {
                          selectedCity: formData.city,
                          hasArrondissements: !!cityHasArrondissements,
                          arrondissements: congoArrondissements
                        });
                        return !!cityHasArrondissements;
                      })() && (
                        <div className="space-y-2">
                          <Label htmlFor="arrondissement" className="text-sm font-medium text-gray-700">Arrondissement</Label>
                          <Select value={formData.arrondissement} onValueChange={(value) => handleInputChange('arrondissement', value)}>
                            <SelectTrigger className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                              <SelectValue placeholder="Sélectionnez un arrondissement" />
                            </SelectTrigger>
                            <SelectContent>
                              {(() => {
                                console.log('Rendering arrondissements dropdown:', {
                                  arrondissements: congoArrondissements,
                                  length: congoArrondissements.length,
                                  selectedCity: formData.city
                                });
                                return congoArrondissements.length > 0;
                              })() ? (
                                congoArrondissements.map((arrondissement) => (
                                  <SelectItem key={arrondissement} value={arrondissement}>
                                    {arrondissement}
                                  </SelectItem>
                                ))
                              ) : (
                                <div className="px-2 py-1.5 text-sm text-gray-500">
                                  {(() => {
                                    const cityHasArrondissements = congoArrondissementsData[formData.city as keyof typeof congoArrondissementsData];
                                    if (cityHasArrondissements) {
                                      return 'Chargement des arrondissements...';
                                    } else {
                                      return 'Sélectionnez d\'abord une ville avec arrondissements';
                                    }
                                  })()}
                                </div>
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {/* Quartier */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="quartier" className="text-sm font-medium text-gray-700">Quartier</Label>
                          {formData.quartier && getQuartierType() && (
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                              getQuartierType() === 'proche' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-orange-100 text-orange-800'
                            }`}>
                              {getQuartierType() === 'proche' ? 'Proche (1000 FCFA)' : 'Éloigné (1500 FCFA)'}
                            </span>
                          )}
                        </div>
                        <Select value={formData.quartier} onValueChange={(value) => handleInputChange('quartier', value)}>
                          <SelectTrigger className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                            <SelectValue placeholder="Sélectionnez un quartier" />
                          </SelectTrigger>
                          <SelectContent>
                            {(() => {
                              // Pour les villes avec arrondissements, filtrer les quartiers par arrondissement sélectionné
                              const cityData = congoArrondissementsData[formData.city as keyof typeof congoArrondissementsData];
                              if (cityData && formData.arrondissement) {
                                const quartiers = cityData[formData.arrondissement as keyof typeof cityData] as string[] || [];
                                return (
                                  <>
                                    <div className="px-2 py-1.5 text-sm font-semibold text-gray-700 border-b">
                                      Quartiers de {formData.arrondissement}
                                    </div>
                                    {quartiers.map((quartier: string) => (
                                      <SelectItem key={quartier} value={quartier}>
                                        {quartier}
                                      </SelectItem>
                                    ))}
                                  </>
                                );
                              }

                              // Pour les autres villes, utiliser la logique existante
                              const savedDistricts = addresses.length > 0 ? Array.from(new Set(addresses.map(addr => addr.district))) : [];
                              
                              return (
                                <>
                                  {savedDistricts.length > 0 && (
                                    <>
                                      <div className="px-2 py-1.5 text-sm font-semibold text-gray-700 border-b">
                                        Quartiers sauvegardés
                                      </div>
                                      {savedDistricts.map((district) => (
                                        <SelectItem key={`saved-${district}`} value={district}>
                                          {district}
                                        </SelectItem>
                                      ))}
                                      <div className="border-t my-1"></div>
                                    </>
                                  )}
                                  <div className="px-2 py-1.5 text-sm font-semibold text-gray-700 border-b">
                                    Quartiers du Congo
                                  </div>
                                  {congoDistricts.length > 0 ? (
                                    congoDistricts.filter(district => !savedDistricts.includes(district)).map((district) => (
                                      <SelectItem key={`congo-${district}`} value={district}>
                                        {district}
                                      </SelectItem>
                                    ))
                                  ) : (
                                    <div className="px-2 py-1.5 text-sm text-gray-500">
                                      Chargement des quartiers...
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address" className="text-sm font-medium text-gray-700">Adresse détaillée</Label>
                      <Input
                        id="address"
                        value={formData.address}
                        onChange={(e) => handleInputChange('address', e.target.value)}
                        placeholder="Ex: 123 Avenue des Palmiers, Appartement 4B"
                        className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Méthode de paiement */}
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-medium text-gray-900">Méthode de paiement</h2>
                    </div>
                  </div>
                  <div className="p-6">

                    <RadioGroup
                      value={formData.paymentMethod}
                      onValueChange={(value) => handleInputChange('paymentMethod', value)}
                      className="space-y-3"
                    >
                      {/* Carte bancaire */}
                      <div className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        formData.paymentMethod === 'stripe'
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}>
                        <div className="flex items-center space-x-3">
                          <RadioGroupItem value="stripe" id="stripe" />
                          <CreditCard className="h-5 w-5 text-gray-600" />
                          <div>
                            <Label htmlFor="stripe" className="font-medium text-gray-900 cursor-pointer">
                              Carte bancaire
                            </Label>
                            <p className="text-sm text-gray-500">Visa, Mastercard, American Express</p>
                          </div>
                        </div>
                      </div>

                      {/* MTN Mobile Money */}
                      <div className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        formData.paymentMethod === 'mobile-money'
                          ? 'border-orange-500 bg-orange-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}>
                        <div className="flex items-center space-x-3">
                          <RadioGroupItem value="mobile-money" id="mobile-money" />
                          <Smartphone className="h-5 w-5 text-orange-600" />
                          <div>
                            <Label htmlFor="mobile-money" className="font-medium text-gray-900 cursor-pointer">
                              MTN Mobile Money
                            </Label>
                            <p className="text-sm text-gray-500">Paiement via MTN MoMo</p>
                          </div>
                        </div>
                      </div>

                      {/* Airtel Money */}
                      <div className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        formData.paymentMethod === 'airtel-money'
                          ? 'border-red-500 bg-red-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}>
                        <div className="flex items-center space-x-3">
                          <RadioGroupItem value="airtel-money" id="airtel-money" />
                          <Smartphone className="h-5 w-5 text-red-600" />
                          <div>
                            <Label htmlFor="airtel-money" className="font-medium text-gray-900 cursor-pointer">
                              Airtel Money
                            </Label>
                            <p className="text-sm text-gray-500">Paiement via Airtel Money</p>
                          </div>
                        </div>
                      </div>

                      {/* Paiement à la livraison */}
                      <div className={`border rounded-lg p-4 cursor-pointer transition-all ${
                        formData.paymentMethod === 'espece'
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}>
                        <div className="flex items-center space-x-3">
                          <RadioGroupItem value="espece" id="espece" />
                          <Banknote className="h-5 w-5 text-green-600" />
                          <div>
                            <Label htmlFor="espece" className="font-medium text-gray-900 cursor-pointer">
                              Paiement à la livraison
                            </Label>
                            <p className="text-sm text-gray-500">Payez en espèces à la réception</p>
                          </div>
                        </div>
                      </div>
                    </RadioGroup>

                    {/* Détails de paiement */}
                    {formData.paymentMethod && (
                      <div className="mt-6 pt-6 border-t border-gray-200">
                        {(formData.paymentMethod === "stripe") && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <div className="flex items-center gap-2 text-sm text-blue-800 mb-2">
                              <Shield className="h-4 w-4" />
                              <span className="font-medium">Paiement sécurisé</span>
                            </div>
                            <p className="text-sm text-blue-700">
                              Vous serez redirigé vers Stripe pour saisir vos informations bancaires de manière sécurisée.
                            </p>
                          </div>
                        )}

                        {(formData.paymentMethod === "airtel-money") && (
                          <div className="space-y-4">
                            <Label htmlFor="airtelPhoneNumber" className="text-sm font-medium text-gray-700">
                              Numéro de téléphone Airtel
                            </Label>
                            <div className="relative">
                              <Input
                                id="airtelPhoneNumber"
                                placeholder="06 123 45 67"
                                value={formData.phone_number}
                                onChange={(e) => handleInputChange('phone_number', e.target.value)}
                                className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                                required
                              />
                            </div>
                            <p className="text-sm text-gray-600">
                              Vous recevrez une notification Airtel Money pour confirmer le paiement.
                            </p>
                          </div>
                        )}

                        {(formData.paymentMethod === "mobile-money") && (
                          <div className="space-y-4">
                            <Label htmlFor="phoneNumber" className="text-sm font-medium text-gray-700">
                              Numéro de téléphone MTN
                            </Label>
                            <div className="relative">
                              <Input
                                id="phoneNumber"
                                placeholder="06 123 45 67"
                                value={formData.phone_number}
                                onChange={(e) => handleInputChange('phone_number', e.target.value)}
                                className="h-11 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                                required
                              />
                            </div>
                            <p className="text-sm text-gray-600">
                              Vous recevrez une notification sur votre téléphone pour confirmer le paiement.
                            </p>
                          </div>
                        )}

                        {(formData.paymentMethod === "espece") && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                            <div className="flex items-center gap-2 text-sm text-green-800 mb-2">
                              <CheckCircle className="h-4 w-4" />
                              <span className="font-medium">Paiement à la livraison</span>
                            </div>
                            <p className="text-sm text-green-700">
                              Vous paierez en espèces lors de la réception de votre commande.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Conditions et validation */}
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <div className="p-6">
                    <div className="flex items-start gap-3 mb-6">
                      <input
                        type="checkbox"
                        id="terms"
                        className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        required
                      />
                      <div className="text-sm text-gray-700">
                        <Label htmlFor="terms" className="cursor-pointer">
                          J'accepte les <a href="#" className="text-blue-600 hover:underline">conditions générales de vente</a> et la <a href="#" className="text-blue-600 hover:underline">politique de confidentialité</a>
                        </Label>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading || !formData.paymentMethod || !formData.full_name || !formData.city || !formData.address || 
                        (() => {
                          const cityHasArrondissements = congoArrondissementsData[formData.city as keyof typeof congoArrondissementsData];
                          return cityHasArrondissements ? (!formData.arrondissement || !formData.quartier) : !formData.quartier;
                        })()}
                      className={`w-full py-3 px-6 text-lg font-medium transition-all duration-200 rounded-lg flex items-center justify-center gap-3 ${
                        loading || !formData.paymentMethod || !formData.full_name || !formData.city || !formData.address ||
                        (() => {
                          const cityHasArrondissements = congoArrondissementsData[formData.city as keyof typeof congoArrondissementsData];
                          return cityHasArrondissements ? (!formData.arrondissement || !formData.quartier) : !formData.quartier;
                        })()
                          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                          : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg'
                      }`}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="animate-spin h-5 w-5" />
                          <span>Traitement en cours...</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-5 w-5" />
                          <span>Passer la commande</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* Order Summary Sidebar - Style Amazon */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-lg border border-gray-200 sticky top-4">
                <div className="px-6 py-4 border-b border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900">Résumé de la commande</h3>
                  <p className="text-sm text-gray-600">{items.length} article{items.length > 1 ? 's' : ''}</p>
                </div>
                
                <div className="p-6 space-y-4">
                  {/* Articles */}
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div key={item.id} className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Package className="h-6 w-6 text-gray-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                          <p className="text-xs text-gray-500">Quantité: {item.quantity}</p>
                        </div>
                        <div className="text-sm font-medium text-gray-900">
                          {formatPrice(item.unitPrice * item.quantity)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Totaux */}
                  <div className="space-y-2 pt-4 border-t border-gray-200">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Sous-total</span>
                      <span className="text-gray-900">{formatPrice(total)}</span>
                    </div>
                    {getDeliveryCommission() > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Commission de livraison</span>
                        <span className="text-orange-600 font-medium">{formatPrice(getDeliveryCommission())}</span>
                      </div>
                    )}
                    {getDeliveryCommission() === 0 && formData.quartier && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Commission de livraison</span>
                        <span className="text-gray-500">Non applicable</span>
                      </div>
                    )}
                    <div className="flex justify-between text-lg font-semibold pt-2 border-t border-gray-200">
                      <span className="text-gray-900">Total</span>
                      <span className="text-gray-900">{formatPrice(totalWithDelivery)}</span>
                    </div>
                  </div>

                  {/* Garanties */}
                  <div className="pt-4 border-t border-gray-200">
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span>Paiement sécurisé</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Truck className="h-4 w-4 text-blue-600" />
                        <span>Livraison selon distance</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span>Retour sous 30 jours</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Order Tracking Modal */}
      <OrderTrackingModal
        isOpen={showOrderTracking}
        onClose={() => {
          setShowOrderTracking(false);
          setTrackingOrderId(null);
        }}
        orderId={trackingOrderId || ''}
      />

      {/* Cash Payment Modal */}
      <CashPaymentModal
        isOpen={showCashPayment}
        onClose={() => {
          setShowCashPayment(false);
          setCashPaymentData(null);
        }}
        orderId={cashPaymentData?.orderId || ''}
        orderNumber={cashPaymentData?.orderNumber || ''}
        totalAmount={cashPaymentData?.totalAmount || 0}
        shippingAddress={cashPaymentData?.shippingAddress || ''}
        deliveryCode={cashPaymentData?.deliveryCode} // Passer le code de validation
      />
    </CheckoutGuard>
  );
}