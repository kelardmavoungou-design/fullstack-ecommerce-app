import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Textarea } from "./ui/textarea";
import { Switch } from "./ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Separator } from "./ui/separator";
import { toast } from "sonner";
import {
  User,
  Settings,
  CreditCard,
  Truck,
  Shield,
  Bell,
  FileText,
  HelpCircle,
  Camera,
  Eye,
  EyeOff,
  MapPin,
  Phone,
  Mail,
  Building,
  Banknote,
  AlertTriangle,
  Check,
  X,
  Globe,
  Lock,
  Smartphone,
  MessageSquare,
  Loader2,
  ChevronRight,
  ChevronDown,
  UserCheck,
  Wallet,
  Star,
  TrendingUp,
  BarChart3,
  Download,
  Upload,
  ExternalLink,
  ArrowRight,
  AlertCircle,
  Plus
} from "lucide-react";
import api from "../services/api";

interface SellerProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  avatar: string;
  businessName: string;
  businessType: string;
  businessRegistration: string;
  taxId: string;
  verificationStatus: 'verified' | 'pending' | 'rejected';
}

interface NotificationSettings {
  emailOrders: boolean;
  emailMarketing: boolean;
  emailSecurity: boolean;
  smsOrders: boolean;
  smsMarketing: boolean;
  pushNotifications: boolean;
  weeklyReports: boolean;
  monthlyReports: boolean;
}

interface PaymentSettings {
  mobileMoney: boolean;
  airtelMoney: boolean;
  cash: boolean;
  bankAccount: string;
  commissionRate: string;
  paymentFrequency: string;
}

interface ShippingSettings {
  freeShippingThreshold: string;
  standardShippingPrice: string;
  expressShippingPrice: string;
  deliveryZones: string[];
  processingTime: string;
  returnPolicy: string;
}

interface SidebarSection {
  id: string;
  title: string;
  icon: React.ComponentType<any>;
  items: SidebarItem[];
  isExpanded?: boolean;
}

interface SidebarItem {
  id: string;
  title: string;
  description?: string;
  icon?: React.ComponentType<any>;
  badge?: string;
  isActive?: boolean;
  isNew?: boolean;
  hasSubItems?: boolean;
  subItems?: SidebarItem[];
}

export function SellerSettings() {
  const [activeTab, setActiveTab] = useState("profile");
  const [showPassword, setShowPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [expandedSections, setExpandedSections] = useState<string[]>(['account', 'payments']);

  const [profile, setProfile] = useState<SellerProfile>({
    firstName: " ",
    lastName: "",
    email: " ",
    phone: " ",
    address: " ",
    city: " ",
    country: " ",
    avatar: " ",
    businessName: " ",
    businessType: " ",
    businessRegistration: " ",
    taxId: " ",
    verificationStatus: "verified"
  });

  const [notifications, setNotifications] = useState<NotificationSettings>({
    emailOrders: true,
    emailMarketing: false,
    emailSecurity: true,
    smsOrders: true,
    smsMarketing: false,
    pushNotifications: true,
    weeklyReports: true,
    monthlyReports: true
  });

  const [payments, setPayments] = useState<PaymentSettings>({
    mobileMoney: true,
    airtelMoney: true,
    cash: true,
    bankAccount: " ",
    commissionRate: "3.5%",
    paymentFrequency: "weekly"
  });

  const [shipping, setShipping] = useState<ShippingSettings>({
    freeShippingThreshold: "50000",
    standardShippingPrice: "2000",
    expressShippingPrice: "5000",
    deliveryZones: ["Pointe-Noire", "Brazzaville", "Dolisie"],
    processingTime: "1-2 jours",
    returnPolicy: "14 jours"
  });

  // Structure de la sidebar inspirée d'Amazon.fr
  const sidebarSections: SidebarSection[] = [
    {
      id: 'account',
      title: 'Votre compte',
      icon: User,
      isExpanded: expandedSections.includes('account'),
      items: [
        {
          id: 'profile',
          title: 'Profil vendeur',
          description: 'Informations personnelles et entreprise',
          icon: UserCheck,
          isActive: activeTab === 'profile'
        },
        {
          id: 'verification',
          title: 'Vérification du compte',
          description: 'Statut et documents',
          icon: Shield,
          badge: profile.verificationStatus === 'verified' ? 'Vérifié' : 'En attente',
          isActive: activeTab === 'verification'
        },
        {
          id: 'preferences',
          title: 'Préférences',
          description: 'Langue, devise, thème',
          icon: Settings,
          isActive: activeTab === 'preferences'
        }
      ]
    },
    {
      id: 'payments',
      title: 'Paiements et retraits',
      icon: CreditCard,
      isExpanded: expandedSections.includes('payments'),
      items: [
        {
          id: 'payments',
          title: 'Moyens de paiement',
          description: 'Mobile Money, comptes bancaires',
          icon: Wallet,
          isActive: activeTab === 'payments'
        },
        {
          id: 'withdrawals',
          title: 'Retraits',
          description: 'Gérer vos retraits',
          icon: ArrowRight,
          isActive: activeTab === 'withdrawals'
        },
        {
          id: 'commissions',
          title: 'Commissions et frais',
          description: 'Taux et historique',
          icon: TrendingUp,
          isActive: activeTab === 'commissions'
        }
      ]
    },
    {
      id: 'business',
      title: 'Gestion commerciale',
      icon: Building,
      isExpanded: expandedSections.includes('business'),
      items: [
        {
          id: 'shipping',
          title: 'Livraison',
          description: 'Tarifs et zones de livraison',
          icon: Truck,
          isActive: activeTab === 'shipping'
        },
        {
          id: 'inventory',
          title: 'Inventaire',
          description: 'Gestion des stocks',
          icon: BarChart3,
          isActive: activeTab === 'inventory'
        },
        {
          id: 'analytics',
          title: 'Analyses et rapports',
          description: 'Performance et statistiques',
          icon: BarChart3,
          isActive: activeTab === 'analytics'
        }
      ]
    },
    {
      id: 'security',
      title: 'Sécurité et confidentialité',
      icon: Shield,
      isExpanded: expandedSections.includes('security'),
      items: [
        {
          id: 'security',
          title: 'Sécurité du compte',
          description: 'Mot de passe, 2FA, sessions',
          icon: Lock,
          isActive: activeTab === 'security'
        },
        {
          id: 'privacy',
          title: 'Confidentialité',
          description: 'Données personnelles et cookies',
          icon: Eye,
          isActive: activeTab === 'privacy'
        },
        {
          id: 'data-export',
          title: 'Export des données',
          description: 'Télécharger vos données',
          icon: Download,
          isActive: activeTab === 'data-export'
        }
      ]
    },
    {
      id: 'notifications',
      title: 'Notifications',
      icon: Bell,
      isExpanded: expandedSections.includes('notifications'),
      items: [
        {
          id: 'notifications',
          title: 'Préférences de notification',
          description: 'Email, SMS, push',
          icon: Bell,
          isActive: activeTab === 'notifications'
        },
        {
          id: 'alerts',
          title: 'Alertes importantes',
          description: 'Commandes, paiements, sécurité',
          icon: AlertCircle,
          isActive: activeTab === 'alerts'
        }
      ]
    },
    {
      id: 'support',
      title: 'Aide et support',
      icon: HelpCircle,
      isExpanded: expandedSections.includes('support'),
      items: [
        {
          id: 'support',
          title: 'Centre d\'aide',
          description: 'FAQ et guides',
          icon: HelpCircle,
          isActive: activeTab === 'support'
        },
        {
          id: 'contact',
          title: 'Nous contacter',
          description: 'Support technique',
          icon: MessageSquare,
          isActive: activeTab === 'contact'
        },
        {
          id: 'feedback',
          title: 'Commentaires',
          description: 'Partagez votre avis',
          icon: Star,
          isActive: activeTab === 'feedback'
        }
      ]
    }
  ];

  // Load seller profile on component mount
  useEffect(() => {
    const loadSellerProfile = async () => {
      try {
        const response = await api.get('/seller/profile');
        const profileData = response.data.profile;

        setProfile({
          firstName: profileData.firstName || "",
          lastName: profileData.lastName || "",
          email: profileData.email || "",
          phone: profileData.phone || "",
          address: profileData.address || "",
          city: profileData.city || "",
          country: profileData.country || "République du Congo",
          avatar: profileData.avatar || "",
          businessName: profileData.businessName || "",
          businessType: profileData.businessType || "",
          businessRegistration: profileData.businessRegistration || "",
          taxId: profileData.taxId || "",
          verificationStatus: profileData.verificationStatus || "verified"
        });
      } catch (error) {
        console.error('Error loading seller profile:', error);
        toast.error("Erreur lors du chargement du profil");
      } finally {
        setLoading(false);
      }
    };

    loadSellerProfile();
  }, []);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await api.put('/seller/profile', {
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
        city: profile.city,
        country: profile.country,
        businessName: profile.businessName,
        businessType: profile.businessType,
        businessRegistration: profile.businessRegistration,
        taxId: profile.taxId
      });
      toast.success("Profil mis à jour avec succès");
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error("Erreur lors de la sauvegarde du profil");
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error("Veuillez sélectionner une image valide");
      return;
    }

    // Validate file size (2MB max)
    if (file.size > 2 * 1024 * 1024) {
      toast.error("L'image ne doit pas dépasser 2MB");
      return;
    }

    try {
      // Convert to base64
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        try {
          const response = await api.post('/seller/profile/avatar', {
            avatar: base64
          });

          // Update profile with new avatar URL
          setProfile(prev => ({
            ...prev,
            avatar: response.data.avatar
          }));

          toast.success("Photo de profil mise à jour avec succès");
        } catch (error) {
          console.error('Error uploading avatar:', error);
          toast.error("Erreur lors du téléchargement de la photo");
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error processing image:', error);
      toast.error("Erreur lors du traitement de l'image");
    }
  };

  const handleSaveNotifications = () => {
    toast.success("Préférences de notification sauvegardées");
  };

  const handleSavePayments = () => {
    toast.success("Paramètres de paiement mis à jour");
  };

  const handleSaveShipping = () => {
    toast.success("Paramètres de livraison sauvegardés");
  };

  const handleChangePassword = () => {
    if (newPassword !== confirmPassword) {
      toast.error("Les mots de passe ne correspondent pas");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères");
      return;
    }
    toast.success("Mot de passe modifié avec succès");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  // Fonctions de gestion de la sidebar
  const toggleSidebar = () => {
    setSidebarExpanded(!sidebarExpanded);
  };

  const toggleSection = (sectionId: string) => {
    setExpandedSections(prev => 
      prev.includes(sectionId) 
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const handleSidebarItemClick = (itemId: string) => {
    setActiveTab(itemId);
  };

  const getVerificationBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return (
          <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
            <Check className="h-3 w-3 mr-1" />
            Vérifié
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100">
            <AlertTriangle className="h-3 w-3 mr-1" />
            En attente
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-red-100 text-red-800 hover:bg-red-100">
            <X className="h-3 w-3 mr-1" />
            Rejeté
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // Composant de sidebar inspiré d'Amazon.fr
  const renderSidebar = () => (
    <div className={`bg-white border-r border-gray-200 transition-all duration-300 ${
      sidebarExpanded ? 'w-80' : 'w-16'
    }`}>
      {/* En-tête de la sidebar */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          {sidebarExpanded && (
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Paramètres</h2>
              <p className="text-sm text-gray-500">Gérez votre compte vendeur</p>
            </div>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={toggleSidebar}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            {sidebarExpanded ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Navigation de la sidebar */}
      <div className="flex-1 overflow-y-auto">
        <nav className="p-4 space-y-2">
          {sidebarSections.map((section) => (
            <div key={section.id} className="space-y-1">
              {/* En-tête de section */}
              <Button
                variant="ghost"
                className={`w-full justify-start h-auto p-3 hover:bg-gray-100 ${
                  sidebarExpanded ? 'justify-between' : 'justify-center'
                }`}
                onClick={() => toggleSection(section.id)}
              >
                <div className="flex items-center space-x-3">
                  <section.icon className="h-5 w-5 text-gray-600" />
                  {sidebarExpanded && (
                    <span className="font-medium text-gray-900">{section.title}</span>
                  )}
                </div>
                {sidebarExpanded && (
                  expandedSections.includes(section.id) ? 
                    <ChevronDown className="h-4 w-4 text-gray-500" /> : 
                    <ChevronRight className="h-4 w-4 text-gray-500" />
                )}
              </Button>

              {/* Items de la section */}
              {expandedSections.includes(section.id) && (
                <div className="space-y-1 ml-6">
                  {section.items.map((item) => (
                    <Button
                      key={item.id}
                      variant="ghost"
                      className={`w-full justify-start h-auto p-3 text-left hover:bg-blue-50 ${
                        item.isActive ? 'bg-blue-50 text-blue-700 border-l-2 border-blue-600' : 'text-gray-700'
                      } ${sidebarExpanded ? 'justify-start' : 'justify-center'}`}
                      onClick={() => handleSidebarItemClick(item.id)}
                    >
                      <div className="flex items-center space-x-3 w-full">
                        {item.icon && <item.icon className="h-4 w-4 flex-shrink-0" />}
                        {sidebarExpanded && (
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="font-medium truncate">{item.title}</span>
                              <div className="flex items-center space-x-2">
                                {item.badge && (
                                  <Badge 
                                    variant="secondary" 
                                    className={`text-xs ${
                                      item.badge === 'Vérifié' 
                                        ? 'bg-green-100 text-green-800' 
                                        : 'bg-orange-100 text-orange-800'
                                    }`}
                                  >
                                    {item.badge}
                                  </Badge>
                                )}
                                {item.isNew && (
                                  <Badge variant="default" className="bg-blue-600 text-white text-xs">
                                    Nouveau
                                  </Badge>
                                )}
                              </div>
                            </div>
                            {item.description && (
                              <p className="text-xs text-gray-500 mt-1 truncate">{item.description}</p>
                            )}
                          </div>
                        )}
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>

      {/* Pied de page de la sidebar */}
      {sidebarExpanded && (
        <div className="p-4 border-t border-gray-200 bg-gray-50">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Globe className="h-4 w-4" />
              <span>Version 2.1.0</span>
            </div>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Shield className="h-4 w-4" />
              <span>Sécurisé et chiffré</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderProfile = () => (
    <div className="space-y-6">
      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Informations personnelles</CardTitle>
          <CardDescription>Gérez vos informations de profil vendeur</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar */}
          <div className="flex items-center space-x-4">
            <Avatar className="h-20 w-20">
              <AvatarImage src={profile.avatar} alt={profile.firstName} />
              <AvatarFallback className="bg-somba-accent text-white text-lg">
                {profile.firstName[0]}{profile.lastName[0]}
              </AvatarFallback>
            </Avatar>
            <div>
              <Button
                variant="outline"
                className="border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
                onClick={() => document.getElementById('avatar-input')?.click()}
              >
                <Camera className="h-4 w-4 mr-2" />
                Changer la photo
              </Button>
              <input
                id="avatar-input"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <p className="text-sm text-somba-text-light mt-1">
                Formats acceptés : JPG, PNG. Taille max : 2MB
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Prénom</Label>
              <Input
                value={profile.firstName}
                onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label>Nom</Label>
              <Input
                value={profile.lastName}
                onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label>Téléphone</Label>
              <Input
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label>Ville</Label>
              <Input
                value={profile.city}
                onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label>Pays</Label>
              <Select value={profile.country} onValueChange={(value) => setProfile({ ...profile, country: value })}>
                <SelectTrigger className="bg-somba-light border-somba-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="République du Congo">République du Congo</SelectItem>
                  <SelectItem value="République démocratique du Congo">République démocratique du Congo</SelectItem>
                  <SelectItem value="Cameroun">Cameroun</SelectItem>
                  <SelectItem value="Gabon">Gabon</SelectItem>
                  <SelectItem value="Centrafrique">Centrafrique</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label>Adresse complète</Label>
            <Textarea
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className="bg-somba-light border-somba-primary/20"
            />
          </div>

          <Button
            onClick={handleSaveProfile}
            disabled={saving}
            className="bg-somba-accent hover:bg-somba-accent/90"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Sauvegarde...
              </>
            ) : (
              "Sauvegarder les modifications"
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Business Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary flex items-center justify-between">
            Informations d'entreprise
            {getVerificationBadge(profile.verificationStatus)}
          </CardTitle>
          <CardDescription>Informations légales de votre entreprise</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Nom de l'entreprise</Label>
              <Input
                value={profile.businessName}
                onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label>Type d'entreprise</Label>
              <Select value={profile.businessType} onValueChange={(value) => setProfile({ ...profile, businessType: value })}>
                <SelectTrigger className="bg-somba-light border-somba-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Société à responsabilité limitée">SARL</SelectItem>
                  <SelectItem value="Société anonyme">SA</SelectItem>
                  <SelectItem value="Entreprise individuelle">Entreprise individuelle</SelectItem>
                  <SelectItem value="Auto-entrepreneur">Auto-entrepreneur</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Numéro d'enregistrement</Label>
              <Input
                value={profile.businessRegistration}
                onChange={(e) => setProfile({ ...profile, businessRegistration: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
            <div className="space-y-2">
              <Label>Numéro fiscal</Label>
              <Input
                value={profile.taxId}
                onChange={(e) => setProfile({ ...profile, taxId: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
              />
            </div>
          </div>

          {profile.verificationStatus !== 'verified' && (
            <div className="p-4 border border-orange-200 rounded-lg bg-orange-50">
              <div className="flex items-center space-x-2 mb-2">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <p className="font-medium text-orange-800">Vérification requise</p>
              </div>
              <p className="text-sm text-orange-700 mb-3">
                Votre compte nécessite une vérification pour accéder à toutes les fonctionnalités.
              </p>
              <Button size="sm" className="bg-orange-600 hover:bg-orange-700">
                <FileText className="h-4 w-4 mr-2" />
                Soumettre les documents
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderPayments = () => (
    <div className="space-y-6">
      {/* Payment Methods */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Moyens de paiement</CardTitle>
          <CardDescription>Configurez les méthodes de paiement acceptées</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <Smartphone className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Mobile Money</p>
                  <p className="text-sm text-somba-text-light">Orange Money, MTN Money</p>
                </div>
              </div>
              <Switch
                checked={payments.mobileMoney}
                onCheckedChange={(checked) => setPayments({ ...payments, mobileMoney: checked })}
              />
            </div>

            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <Smartphone className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Airtel Money</p>
                  <p className="text-sm text-somba-text-light">Paiements via Airtel Money</p>
                </div>
              </div>
              <Switch
                checked={payments.airtelMoney}
                onCheckedChange={(checked) => setPayments({ ...payments, airtelMoney: checked })}
              />
            </div>

            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <Banknote className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Paiement en espèces</p>
                  <p className="text-sm text-somba-text-light">Livraison contre remboursement</p>
                </div>
              </div>
              <Switch
                checked={payments.cash}
                onCheckedChange={(checked) => setPayments({ ...payments, cash: checked })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Bank Account */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Compte bancaire</CardTitle>
          <CardDescription>Compte pour recevoir vos paiements</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Numéro de compte bancaire</Label>
            <Input
              value={payments.bankAccount}
              onChange={(e) => setPayments({ ...payments, bankAccount: e.target.value })}
              className="bg-somba-light border-somba-primary/20"
              placeholder="CI05 CI000 XXXX XXXX XXXX XXXX XX"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Taux de commission</Label>
              <Input
                value={payments.commissionRate}
                disabled
                className="bg-gray-100 border-somba-primary/20"
              />
              <p className="text-xs text-somba-text-light">
                Taux fixé par la plateforme
              </p>
            </div>
            <div className="space-y-2">
              <Label>Fréquence de paiement</Label>
              <Select value={payments.paymentFrequency} onValueChange={(value) => setPayments({ ...payments, paymentFrequency: value })}>
                <SelectTrigger className="bg-somba-light border-somba-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Quotidien</SelectItem>
                  <SelectItem value="weekly">Hebdomadaire</SelectItem>
                  <SelectItem value="biweekly">Bi-hebdomadaire</SelectItem>
                  <SelectItem value="monthly">Mensuel</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={handleSavePayments} className="bg-somba-accent hover:bg-somba-accent/90">
            Sauvegarder les paramètres
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const renderShipping = () => (
    <div className="space-y-6">
      {/* Shipping Rates */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Tarifs de livraison</CardTitle>
          <CardDescription>Configurez vos prix et zones de livraison</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Seuil livraison gratuite</Label>
              <Input
                value={shipping.freeShippingThreshold}
                onChange={(e) => setShipping({ ...shipping, freeShippingThreshold: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
                placeholder="50000"
              />
              <p className="text-xs text-somba-text-light">En F CFA</p>
            </div>
            <div className="space-y-2">
              <Label>Livraison standard</Label>
              <Input
                value={shipping.standardShippingPrice}
                onChange={(e) => setShipping({ ...shipping, standardShippingPrice: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
                placeholder="2000"
              />
              <p className="text-xs text-somba-text-light">En F CFA</p>
            </div>
            <div className="space-y-2">
              <Label>Livraison express</Label>
              <Input
                value={shipping.expressShippingPrice}
                onChange={(e) => setShipping({ ...shipping, expressShippingPrice: e.target.value })}
                className="bg-somba-light border-somba-primary/20"
                placeholder="5000"
              />
              <p className="text-xs text-somba-text-light">En F CFA</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Délai de traitement</Label>
              <Select value={shipping.processingTime} onValueChange={(value) => setShipping({ ...shipping, processingTime: value })}>
                <SelectTrigger className="bg-somba-light border-somba-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Même jour">Même jour</SelectItem>
                  <SelectItem value="1-2 jours">1-2 jours</SelectItem>
                  <SelectItem value="2-3 jours">2-3 jours</SelectItem>
                  <SelectItem value="3-5 jours">3-5 jours</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Politique de retour</Label>
              <Select value={shipping.returnPolicy} onValueChange={(value) => setShipping({ ...shipping, returnPolicy: value })}>
                <SelectTrigger className="bg-somba-light border-somba-primary/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7 jours">7 jours</SelectItem>
                  <SelectItem value="14 jours">14 jours</SelectItem>
                  <SelectItem value="30 jours">30 jours</SelectItem>
                  <SelectItem value="Pas de retour">Pas de retour</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delivery Zones */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Zones de livraison</CardTitle>
          <CardDescription>Gérez les zones où vous livrez vos produits</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {shipping.deliveryZones.map((zone, index) => (
              <div key={index} className="flex items-center justify-between p-3 border border-somba-primary/10 rounded-lg">
                <div className="flex items-center space-x-3">
                  <MapPin className="h-5 w-5 text-somba-primary" />
                  <span className="font-medium text-somba-primary">{zone}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-300 text-red-600 hover:bg-red-50"
                  onClick={() => {
                    const newZones = shipping.deliveryZones.filter((_, i) => i !== index);
                    setShipping({ ...shipping, deliveryZones: newZones });
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          
          <Button 
            variant="outline" 
            className="w-full border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
            onClick={() => {
              const newZone = prompt("Entrez le nom de la nouvelle zone de livraison:");
              if (newZone) {
                setShipping({ ...shipping, deliveryZones: [...shipping.deliveryZones, newZone] });
              }
            }}
          >
            <MapPin className="h-4 w-4 mr-2" />
            Ajouter une zone
          </Button>

          <Button onClick={handleSaveShipping} className="bg-somba-accent hover:bg-somba-accent/90">
            Sauvegarder les paramètres
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const renderSecurity = () => (
    <div className="space-y-6">
      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Changer le mot de passe</CardTitle>
          <CardDescription>Assurez-vous d'utiliser un mot de passe fort</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Mot de passe actuel</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="bg-somba-light border-somba-primary/20 pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Nouveau mot de passe</Label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="bg-somba-light border-somba-primary/20"
            />
          </div>

          <div className="space-y-2">
            <Label>Confirmer le nouveau mot de passe</Label>
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="bg-somba-light border-somba-primary/20"
            />
          </div>

          <Button onClick={handleChangePassword} className="bg-somba-accent hover:bg-somba-accent/90">
            <Lock className="h-4 w-4 mr-2" />
            Changer le mot de passe
          </Button>
        </CardContent>
      </Card>

      {/* Two-Factor Authentication */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Authentification à deux facteurs</CardTitle>
          <CardDescription>Renforcez la sécurité de votre compte</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
            <div className="flex items-center space-x-3">
              <Shield className="h-5 w-5 text-somba-primary" />
              <div>
                <p className="font-medium text-somba-primary">2FA via SMS</p>
                <p className="text-sm text-somba-text-light">
                  {twoFactorEnabled ? "Activé" : "Désactivé"} - Code de vérification par SMS
                </p>
              </div>
            </div>
            <Switch
              checked={twoFactorEnabled}
              onCheckedChange={(checked) => {
                setTwoFactorEnabled(checked);
                toast.success(checked ? "2FA activé" : "2FA désactivé");
              }}
            />
          </div>

          {twoFactorEnabled && (
            <div className="p-4 border border-green-200 rounded-lg bg-green-50">
              <div className="flex items-center space-x-2 mb-2">
                <Check className="h-5 w-5 text-green-600" />
                <p className="font-medium text-green-800">Authentification à deux facteurs activée</p>
              </div>
              <p className="text-sm text-green-700">
                Votre compte est maintenant protégé par l'authentification à deux facteurs.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Session Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Sessions actives</CardTitle>
          <CardDescription>Gérez vos connexions sur différents appareils</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border border-somba-primary/10 rounded-lg bg-green-50">
              <div>
                <p className="font-medium text-somba-primary">Session actuelle</p>
                <p className="text-sm text-somba-text-light">Chrome sur Windows • Pointe-Noire, CG</p>
                <p className="text-xs text-somba-text-light">Connecté maintenant</p>
              </div>
              <Badge className="bg-green-100 text-green-800">Actuel</Badge>
            </div>
            
            <div className="flex items-center justify-between p-3 border border-somba-primary/10 rounded-lg">
              <div>
                <p className="font-medium text-somba-primary">Mobile Chrome</p>
                <p className="text-sm text-somba-text-light">Android • Pointe-Noire, CG</p>
                <p className="text-xs text-somba-text-light">Il y a 2 heures</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="border-red-300 text-red-600 hover:bg-red-50"
              >
                Déconnecter
              </Button>
            </div>
          </div>

          <Button 
            variant="outline" 
            className="w-full border-red-300 text-red-600 hover:bg-red-50"
          >
            Déconnecter tous les autres appareils
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const renderNotifications = () => (
    <div className="space-y-6">
      {/* Email Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Notifications par email</CardTitle>
          <CardDescription>Configurez vos préférences de notifications email</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Nouvelles commandes</p>
                  <p className="text-sm text-somba-text-light">Recevoir un email pour chaque nouvelle commande</p>
                </div>
              </div>
              <Switch
                checked={notifications.emailOrders}
                onCheckedChange={(checked) => setNotifications({ ...notifications, emailOrders: checked })}
              />
            </div>

            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Marketing et promotions</p>
                  <p className="text-sm text-somba-text-light">Conseils, nouveautés et offres spéciales</p>
                </div>
              </div>
              <Switch
                checked={notifications.emailMarketing}
                onCheckedChange={(checked) => setNotifications({ ...notifications, emailMarketing: checked })}
              />
            </div>

            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <Shield className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Alertes de sécurité</p>
                  <p className="text-sm text-somba-text-light">Connexions suspectes et modifications du compte</p>
                </div>
              </div>
              <Switch
                checked={notifications.emailSecurity}
                onCheckedChange={(checked) => setNotifications({ ...notifications, emailSecurity: checked })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* SMS Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Notifications SMS</CardTitle>
          <CardDescription>Recevez des notifications importantes par SMS</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <MessageSquare className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Commandes urgentes</p>
                  <p className="text-sm text-somba-text-light">SMS pour les commandes importantes</p>
                </div>
              </div>
              <Switch
                checked={notifications.smsOrders}
                onCheckedChange={(checked) => setNotifications({ ...notifications, smsOrders: checked })}
              />
            </div>

            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <MessageSquare className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Promotions SMS</p>
                  <p className="text-sm text-somba-text-light">Offres spéciales par SMS</p>
                </div>
              </div>
              <Switch
                checked={notifications.smsMarketing}
                onCheckedChange={(checked) => setNotifications({ ...notifications, smsMarketing: checked })}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reports */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Rapports automatiques</CardTitle>
          <CardDescription>Recevez des rapports de performance réguliers</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <FileText className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Rapport hebdomadaire</p>
                  <p className="text-sm text-somba-text-light">Résumé des ventes et performances</p>
                </div>
              </div>
              <Switch
                checked={notifications.weeklyReports}
                onCheckedChange={(checked) => setNotifications({ ...notifications, weeklyReports: checked })}
              />
            </div>

            <div className="flex items-center justify-between p-4 border border-somba-primary/10 rounded-lg">
              <div className="flex items-center space-x-3">
                <FileText className="h-5 w-5 text-somba-primary" />
                <div>
                  <p className="font-medium text-somba-primary">Rapport mensuel</p>
                  <p className="text-sm text-somba-text-light">Analyse détaillée du mois</p>
                </div>
              </div>
              <Switch
                checked={notifications.monthlyReports}
                onCheckedChange={(checked) => setNotifications({ ...notifications, monthlyReports: checked })}
              />
            </div>
          </div>

          <Button onClick={handleSaveNotifications} className="bg-somba-accent hover:bg-somba-accent/90">
            Sauvegarder les préférences
          </Button>
        </CardContent>
      </Card>
    </div>
  );

  const renderSupport = () => (
    <div className="space-y-6">
      {/* Help Center */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Centre d'aide</CardTitle>
          <CardDescription>Trouvez rapidement les réponses à vos questions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Button 
              variant="outline" 
              className="justify-start h-auto p-4 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
            >
              <div className="text-left">
                <div className="flex items-center space-x-2 mb-1">
                  <HelpCircle className="h-5 w-5" />
                  <span className="font-medium">Guide du vendeur</span>
                </div>
                <p className="text-sm opacity-70">Comment bien vendre sur SOMBA</p>
              </div>
            </Button>

            <Button 
              variant="outline" 
              className="justify-start h-auto p-4 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
            >
              <div className="text-left">
                <div className="flex items-center space-x-2 mb-1">
                  <CreditCard className="h-5 w-5" />
                  <span className="font-medium">Paiements & Commissions</span>
                </div>
                <p className="text-sm opacity-70">Comprendre les frais et paiements</p>
              </div>
            </Button>

            <Button 
              variant="outline" 
              className="justify-start h-auto p-4 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
            >
              <div className="text-left">
                <div className="flex items-center space-x-2 mb-1">
                  <Truck className="h-5 w-5" />
                  <span className="font-medium">Livraison & Logistique</span>
                </div>
                <p className="text-sm opacity-70">Optimiser vos livraisons</p>
              </div>
            </Button>

            <Button 
              variant="outline" 
              className="justify-start h-auto p-4 border-somba-primary text-somba-primary hover:bg-somba-primary hover:text-white"
            >
              <div className="text-left">
                <div className="flex items-center space-x-2 mb-1">
                  <FileText className="h-5 w-5" />
                  <span className="font-medium">Politiques & CGV</span>
                </div>
                <p className="text-sm opacity-70">Conditions générales de vente</p>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Contact Support */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Contacter le support</CardTitle>
          <CardDescription>Notre équipe est là pour vous aider</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border border-somba-primary/10 rounded-lg">
              <Phone className="h-8 w-8 text-somba-accent mx-auto mb-2" />
              <p className="font-medium text-somba-primary">Téléphone</p>
              <p className="text-sm text-somba-text-light">+225 27 XX XX XX XX</p>
              <p className="text-xs text-somba-text-light mt-1">Lun-Ven 8h-18h</p>
            </div>

            <div className="text-center p-4 border border-somba-primary/10 rounded-lg">
              <Mail className="h-8 w-8 text-somba-accent mx-auto mb-2" />
              <p className="font-medium text-somba-primary">Email</p>
              <p className="text-sm text-somba-text-light">vendeurs@somba.ci</p>
              <p className="text-xs text-somba-text-light mt-1">Réponse sous 24h</p>
            </div>

            <div className="text-center p-4 border border-somba-primary/10 rounded-lg">
              <MessageSquare className="h-8 w-8 text-somba-accent mx-auto mb-2" />
              <p className="font-medium text-somba-primary">Chat en direct</p>
              <p className="text-sm text-somba-text-light">Support instantané</p>
              <Button size="sm" className="bg-somba-accent hover:bg-somba-accent/90 mt-2">
                Démarrer le chat
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Platform Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Informations de la plateforme</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-somba-text-light">Version de l'application</span>
            <span className="font-medium text-somba-primary">v2.1.0</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-somba-text-light">Dernière mise à jour</span>
            <span className="font-medium text-somba-primary">15 Janvier 2024</span>
          </div>
          <Separator />
          <div className="flex space-x-4">
            <Button variant="outline" size="sm" className="border-somba-primary text-somba-primary">
              <FileText className="h-4 w-4 mr-2" />
              Conditions d'utilisation
            </Button>
            <Button variant="outline" size="sm" className="border-somba-primary text-somba-primary">
              <Shield className="h-4 w-4 mr-2" />
              Politique de confidentialité
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  // Nouvelles fonctions de rendu pour les sections manquantes
  const renderVerification = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Vérification du compte</CardTitle>
          <CardDescription>Statut de vérification et documents requis</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center space-x-3">
              <Shield className="h-8 w-8 text-somba-primary" />
              <div>
                <h3 className="font-semibold text-gray-900">Statut de vérification</h3>
                <p className="text-sm text-gray-600">Votre compte est {profile.verificationStatus === 'verified' ? 'vérifié' : 'en attente de vérification'}</p>
              </div>
            </div>
            {getVerificationBadge(profile.verificationStatus)}
          </div>
          
          {profile.verificationStatus !== 'verified' && (
            <div className="p-4 border border-orange-200 rounded-lg bg-orange-50">
              <div className="flex items-center space-x-2 mb-3">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <h4 className="font-medium text-orange-800">Documents requis</h4>
              </div>
              <ul className="space-y-2 text-sm text-orange-700">
                <li>• Carte d'identité nationale ou passeport</li>
                <li>• Registre de commerce ou document équivalent</li>
                <li>• Justificatif de domicile récent</li>
                <li>• Photo de votre magasin (si applicable)</li>
              </ul>
              <Button className="mt-4 bg-orange-600 hover:bg-orange-700">
                <Upload className="h-4 w-4 mr-2" />
                Télécharger les documents
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );

  const renderPreferences = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Préférences générales</CardTitle>
          <CardDescription>Personnalisez votre expérience sur la plateforme</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Langue</Label>
              <Select defaultValue="fr">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fr">Français</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Devise</Label>
              <Select defaultValue="xaf">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="xaf">FCFA</SelectItem>
                  <SelectItem value="usd">USD</SelectItem>
                  <SelectItem value="eur">EUR</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Mode sombre</Label>
                <p className="text-sm text-gray-500">Activer le thème sombre</p>
              </div>
              <Switch />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Notifications sonores</Label>
                <p className="text-sm text-gray-500">Jouer des sons pour les notifications</p>
              </div>
              <Switch defaultChecked />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderWithdrawals = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Gestion des retraits</CardTitle>
          <CardDescription>Configurez et gérez vos retraits</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Wallet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Fonctionnalité de retraits</h3>
            <p className="text-gray-600 mb-4">Cette section sera bientôt disponible</p>
            <Button variant="outline">
              <ExternalLink className="h-4 w-4 mr-2" />
              Accéder aux retraits
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderCommissions = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Commissions et frais</CardTitle>
          <CardDescription>Consultez vos taux de commission et l'historique des frais</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Historique des commissions</h3>
            <p className="text-gray-600 mb-4">Cette section sera bientôt disponible</p>
            <Button variant="outline">
              <BarChart3 className="h-4 w-4 mr-2" />
              Voir les rapports
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderInventory = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Gestion de l'inventaire</CardTitle>
          <CardDescription>Gérez vos stocks et produits</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Gestion des stocks</h3>
            <p className="text-gray-600 mb-4">Cette section sera bientôt disponible</p>
            <Button variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Ajouter des produits
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderAnalytics = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Analyses et rapports</CardTitle>
          <CardDescription>Consultez vos performances et statistiques</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Tableaux de bord</h3>
            <p className="text-gray-600 mb-4">Cette section sera bientôt disponible</p>
            <Button variant="outline">
              <BarChart3 className="h-4 w-4 mr-2" />
              Voir les analyses
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderPrivacy = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Confidentialité et données</CardTitle>
          <CardDescription>Gérez vos paramètres de confidentialité</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Partage de données avec des partenaires</Label>
                <p className="text-sm text-gray-500">Autoriser le partage anonyme de données pour améliorer les services</p>
              </div>
              <Switch />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Cookies analytiques</Label>
                <p className="text-sm text-gray-500">Accepter les cookies pour l'analyse d'usage</p>
              </div>
              <Switch defaultChecked />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Marketing personnalisé</Label>
                <p className="text-sm text-gray-500">Recevoir des recommandations personnalisées</p>
              </div>
              <Switch defaultChecked />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderDataExport = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Export de vos données</CardTitle>
          <CardDescription>Téléchargez une copie de toutes vos données</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Download className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Télécharger vos données</h3>
            <p className="text-gray-600 mb-4">Obtenez une copie complète de vos données personnelles et commerciales</p>
            <Button>
              <Download className="h-4 w-4 mr-2" />
              Demander l'export
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderAlerts = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Alertes importantes</CardTitle>
          <CardDescription>Configurez les alertes critiques pour votre activité</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Alertes de commandes urgentes</Label>
                <p className="text-sm text-gray-500">Notifications immédiates pour les commandes importantes</p>
              </div>
              <Switch defaultChecked />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Alertes de paiement</Label>
                <p className="text-sm text-gray-500">Notifications pour les paiements reçus ou échoués</p>
              </div>
              <Switch defaultChecked />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Alertes de sécurité</Label>
                <p className="text-sm text-gray-500">Connexions suspectes et modifications du compte</p>
              </div>
              <Switch defaultChecked />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderContact = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Nous contacter</CardTitle>
          <CardDescription>Besoin d'aide ? Notre équipe est là pour vous</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <Phone className="h-6 w-6 text-somba-primary" />
                <div>
                  <h3 className="font-medium">Téléphone</h3>
                  <p className="text-sm text-gray-600">+225 27 XX XX XX XX</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <Mail className="h-6 w-6 text-somba-primary" />
                <div>
                  <h3 className="font-medium">Email</h3>
                  <p className="text-sm text-gray-600">vendeurs@somba.ci</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3">
                <MessageSquare className="h-6 w-6 text-somba-primary" />
                <div>
                  <h3 className="font-medium">Chat en direct</h3>
                  <p className="text-sm text-gray-600">Support instantané</p>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <Button className="w-full">
                <MessageSquare className="h-4 w-4 mr-2" />
                Démarrer le chat
              </Button>
              
              <Button variant="outline" className="w-full">
                <Mail className="h-4 w-4 mr-2" />
                Envoyer un email
              </Button>
              
              <Button variant="outline" className="w-full">
                <Phone className="h-4 w-4 mr-2" />
                Appeler le support
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const renderFeedback = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-somba-primary">Partagez votre avis</CardTitle>
          <CardDescription>Aidez-nous à améliorer la plateforme</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Sujet</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Sélectionnez un sujet" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bug">Signaler un bug</SelectItem>
                  <SelectItem value="feature">Demande de fonctionnalité</SelectItem>
                  <SelectItem value="improvement">Amélioration</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Votre message</Label>
              <Textarea 
                placeholder="Décrivez votre suggestion ou problème..."
                className="min-h-[120px]"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Note générale</Label>
              <div className="flex space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="h-6 w-6 text-gray-300 hover:text-yellow-400 cursor-pointer" />
                ))}
              </div>
            </div>
            
            <Button className="w-full">
              <Star className="h-4 w-4 mr-2" />
              Envoyer le commentaire
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-somba-primary">Paramètres du compte</h1>
          <p className="text-somba-text-light">Gérez vos préférences et paramètres de vendeur</p>
        </div>
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-somba-primary" />
          <span className="ml-2 text-somba-primary">Chargement du profil...</span>
        </div>
      </div>
    );
  }

  // Fonction pour rendre le contenu principal
  const renderMainContent = () => {
    switch (activeTab) {
      case 'profile':
        return renderProfile();
      case 'payments':
        return renderPayments();
      case 'shipping':
        return renderShipping();
      case 'security':
        return renderSecurity();
      case 'notifications':
        return renderNotifications();
      case 'support':
        return renderSupport();
      case 'verification':
        return renderVerification();
      case 'preferences':
        return renderPreferences();
      case 'withdrawals':
        return renderWithdrawals();
      case 'commissions':
        return renderCommissions();
      case 'inventory':
        return renderInventory();
      case 'analytics':
        return renderAnalytics();
      case 'privacy':
        return renderPrivacy();
      case 'data-export':
        return renderDataExport();
      case 'alerts':
        return renderAlerts();
      case 'contact':
        return renderContact();
      case 'feedback':
        return renderFeedback();
      default:
        return renderProfile();
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      {renderSidebar()}
      
      {/* Contenu principal */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          {/* En-tête du contenu */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {sidebarSections
                .flatMap(section => section.items)
                .find(item => item.id === activeTab)?.title || 'Paramètres'}
            </h1>
            <p className="text-gray-600 text-lg">
              {sidebarSections
                .flatMap(section => section.items)
                .find(item => item.id === activeTab)?.description || 'Gérez vos paramètres'}
            </p>
          </div>

          {/* Contenu de la page */}
          {renderMainContent()}
        </div>
      </div>
    </div>
  );
}