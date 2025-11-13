import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import sellerService from "../services/sellerService";
import {
  CreditCard,
  CheckCircle,
  Smartphone,
  Loader2,
  DollarSign,
  Eye,
  EyeOff,
  Plus,
  ArrowRight,
  Info,
  CheckCircle2,
  Zap
} from "lucide-react";

interface Wallet {
  provider: string;
  account: string;
  verified: boolean;
  balance: number;
  available_balance?: number;  // From wallet_balances table
  pending_balance?: number;    // From wallet_balances table
  currency?: string;           // From wallet_balances table
  createdAt?: string;
  lastUsed?: string;
  totalTransactions?: number;
  providerType: 'mobile';
  // Champs spécifiques aux mobiles
  phoneNumber?: string;
}

interface WalletStats {
  totalBalance: number;
  availableBalance?: number;   // From wallet_balances
  pendingBalance?: number;     // From wallet_balances
  lastTransaction: string;
  transactionCount: number;
  paymentMethodBreakdown?: {
    mobile_money: number;
    cash_on_delivery: number;
    airtel_money: number;
    stripe: number;
  };
}

export function WalletSettings() {
  const { } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [showAccountNumber, setShowAccountNumber] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    bank_provider: '',
    bank_account: '',
    // Champs mobiles
    phone_number: ''
  });

  // Pré-remplir avec des valeurs par défaut pour le test
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      bank_provider: 'mtn_money',
      phone_number: '+242069175771'
    }));
  }, []);

  // État pour les statistiques du portefeuille
  const [walletStats, setWalletStats] = useState<WalletStats>({
    totalBalance: 0,
    availableBalance: 0,
    pendingBalance: 0,
    lastTransaction: "",
    transactionCount: 0,
    paymentMethodBreakdown: {
      mobile_money: 0,
      cash_on_delivery: 0,
      airtel_money: 0,
      stripe: 0
    }
  });

  const mobileProviders = [
    { value: 'mtn_money', label: 'MTN Mobile Money', icon: '🟡' },
    { value: 'airtel_money', label: 'Airtel Money', icon: '🔴' }
  ];


  // Charger les informations du portefeuille
  useEffect(() => {
    loadWallet();

    // Mettre à jour automatiquement le portefeuille toutes les 30 secondes
    const interval = setInterval(() => {
      loadWallet();
    }, 30000); // 30 secondes

    return () => clearInterval(interval);
  }, []);

  const loadWallet = async () => {
    try {
      setLoading(true);

      // ✅ CORRECTION: Priorité aux données directes de wallet_balances
      const walletResponse = await fetch('/api/seller/wallet', {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        }
      });

      if (walletResponse.ok) {
        const walletData = await walletResponse.json();
        console.log('👛 Données wallet reçues:', walletData);

        if (walletData.wallet) {
          // ✅ CORRECTION: Utiliser directement les données de wallet_balances
          setWalletStats({
            totalBalance: walletData.wallet.balance || 0,
            availableBalance: walletData.wallet.available_balance || 0,
            pendingBalance: walletData.wallet.pending_balance || 0,
            lastTransaction: walletData.wallet.last_updated || "",
            transactionCount: walletData.monthly_summary?.transaction_count || 0,
            paymentMethodBreakdown: walletData.payment_method_breakdown || {
              mobile_money: 0,
              cash_on_delivery: 0,
              airtel_money: 0,
              stripe: 0
            }
          });
        } else {
          // ✅ CORRECTION: Si pas de données wallet, utiliser calculateWalletFromOrders comme dernier recours
          await calculateWalletFromOrders();
        }
      } else {
        // ✅ CORRECTION: Si l'API échoue, utiliser calculateWalletFromOrders
        await calculateWalletFromOrders();
      }

      // Charger les informations du compte bancaire
      const bankResponse = await sellerService.getBankAccount();

      if (bankResponse.success && bankResponse.data?.bankAccount) {
        setWallet({
          ...bankResponse.data.bankAccount,
          balance: walletStats.totalBalance || 0
        });
        setFormData({
          bank_provider: bankResponse.data.bankAccount.provider || '',
          bank_account: bankResponse.data.bankAccount.account || '',
          phone_number: bankResponse.data.bankAccount.phoneNumber || ''
        });
      }
    } catch (error) {
      console.error('Erreur lors du chargement du portefeuille:', error);
      // ✅ CORRECTION: En cas d'erreur, utiliser calculateWalletFromOrders
      await calculateWalletFromOrders();
    } finally {
      setLoading(false);
    }
  };

  // Nouvelle fonction pour calculer le solde basé sur les commandes (avec gestion des montants en attente)
  const calculateWalletFromOrders = async () => {
    try {
      // Récupérer toutes les boutiques du vendeur
      const shopsResponse = await sellerService.getShops();
      if (!shopsResponse.success) {
        console.warn('Impossible de récupérer les boutiques pour le calcul du solde');
        return;
      }

      const shops = shopsResponse.data || [];
      let availableBalance = 0;
      let pendingBalance = 0;
      let totalTransactions = 0;
      let lastTransactionDate = "";
      const paymentMethodStats = {
        mobile_money: 0,
        cash_on_delivery: 0,
        airtel_money: 0,
        stripe: 0
      };

      // Pour chaque boutique, récupérer les commandes payées
      for (const shop of shops) {
        try {
          const ordersResponse = await sellerService.getOrders(shop.id.toString());
          if (ordersResponse.success && ordersResponse.data) {
            const orders = ordersResponse.data.orders || [];

            // Filtrer les commandes payées (toutes méthodes de paiement)
            const paidOrders = orders.filter((order: any) =>
              order.status === 'paid' ||
              order.status === 'delivered' ||
              order.delivery_status === 'livré' ||
              order.is_delivered === true ||
              order.payment_status === 'completed'
            );

            // Calculer les montants selon le statut de livraison
            paidOrders.forEach((order: any) => {
              // ✅ Correction : Utiliser shop_total pour les commandes multi-boutiques, sinon total
              const amount = order.shop_total !== undefined ? order.shop_total : (order.total || 0);
              const paymentMethod = order.payment_method || 'mobile_money';
              const isDelivered = order.status === 'delivered' ||
                                order.delivery_status === 'livré' ||
                                order.is_delivered === true;

              // Accumuler par méthode de paiement pour les statistiques
              if (paymentMethodStats.hasOwnProperty(paymentMethod)) {
                paymentMethodStats[paymentMethod as keyof typeof paymentMethodStats] += amount;
              }

              // ✅ MODIFIÉ: Logique simplifiée - commande en attente = 0, livrée = montant disponible
              if (isDelivered) {
                // Produit livré : afficher le montant exact disponible
                availableBalance += amount;
              } else {
                // Produit pas encore livré : afficher 0 (rien en attente)
                // pendingBalance reste à 0
              }
            });

            totalTransactions += paidOrders.length;

            // Trouver la dernière transaction
            if (paidOrders.length > 0) {
              const latestOrder = paidOrders.sort((a: any, b: any) =>
                new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
              )[0];
              const orderDate = latestOrder.created_at;
              if (!lastTransactionDate || new Date(orderDate) > new Date(lastTransactionDate)) {
                lastTransactionDate = orderDate;
              }
            }
          }
        } catch (error) {
          console.warn(`Erreur lors de la récupération des commandes pour la boutique ${shop.id}:`, error);
        }
      }

      const totalBalance = availableBalance + pendingBalance;

      // Mettre à jour les statistiques avec les données calculées
      setWalletStats({
        totalBalance: totalBalance,
        availableBalance: availableBalance,
        pendingBalance: pendingBalance,
        lastTransaction: lastTransactionDate || new Date().toISOString(),
        transactionCount: totalTransactions,
        paymentMethodBreakdown: paymentMethodStats
      });

      console.log('💰 Solde calculé depuis les commandes (avec montants en attente):', {
        totalBalance,
        availableBalance,
        pendingBalance,
        totalTransactions,
        paymentMethodStats,
        lastTransactionDate
      });

    } catch (error) {
      console.error('Erreur lors du calcul du solde depuis les commandes:', error);
      // Valeurs par défaut en cas d'erreur
      setWalletStats({
        totalBalance: 0,
        availableBalance: 0,
        pendingBalance: 0,
        lastTransaction: "",
        transactionCount: 0,
        paymentMethodBreakdown: {
          mobile_money: 0,
          cash_on_delivery: 0,
          airtel_money: 0,
          stripe: 0
        }
      });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = async () => {
    // Validation selon le type de fournisseur
    if (!formData.bank_provider) {
      toast.error("Veuillez sélectionner un fournisseur");
      return;
    }

    if (!formData.phone_number) {
      toast.error("Veuillez saisir votre numéro de téléphone");
      return;
    }
    // Pour mobile money, utiliser le numéro de téléphone comme account
    formData.bank_account = formData.phone_number;

    try {
      setSaving(true);
      const response = await sellerService.updateBankAccount(formData);

      if (response.success) {
        toast.success("Portefeuille mis à jour avec succès");
        await loadWallet(); // Recharger les données après mise à jour
      } else {
        toast.error(response.error || "Erreur lors de la mise à jour");
      }
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
      toast.error("Erreur lors de la sauvegarde");
    } finally {
      setSaving(false);
    }
  };


  const getProviderInfo = (provider: string) => {
    return mobileProviders.find(p => p.value === provider);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Chargement...</span>
      </div>
    );
  }

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Métriques principales - Design professionnel inspiré de Stripe/PayPal */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-slate-600">Solde total</p>
                  <div className="h-8 w-8 bg-slate-500 rounded-full flex items-center justify-center">
                    <DollarSign className="h-4 w-4 text-white" />
                  </div>
                </div>
                <p className="text-3xl font-bold text-slate-900 mb-1">
                  {walletStats.totalBalance.toLocaleString('fr-FR')} F CFA
                </p>
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-green-600 font-medium">
                        Recent: {walletStats.availableBalance?.toLocaleString('fr-FR') || 0} F CFA
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                      {/* <span className="text-yellow-600 font-medium">
                        En attente: {walletStats.pendingBalance?.toLocaleString('fr-FR') || 0} F CFA
                      </span> */}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-emerald-600">Transactions totales</p>
                  <div className="h-8 w-8 bg-emerald-500 rounded-full flex items-center justify-center">
                    <CreditCard className="h-4 w-4 text-white" />
                  </div>
                </div>
                <p className="text-3xl font-bold text-emerald-900 mb-1">
                  {walletStats.transactionCount}
                </p>
                <div className="flex items-center">
                  <ArrowRight className="h-3 w-3 text-emerald-600 mr-1" />
                  <span className="text-xs text-emerald-600 font-medium">Validées</span>
                </div>
                {/* Affichage des montants par méthode de paiement */}
                {walletStats.paymentMethodBreakdown && (
                  <div className="mt-3 space-y-1">
                    {walletStats.paymentMethodBreakdown.mobile_money > 0 && (
                      <div className="flex justify-between text-xs text-emerald-700">
                        <span>Mobile Money:</span>
                        <span className="font-medium">{walletStats.paymentMethodBreakdown.mobile_money.toLocaleString('fr-FR')} F CFA</span>
                      </div>
                    )}
                    {walletStats.paymentMethodBreakdown.cash_on_delivery > 0 && (
                      <div className="flex justify-between text-xs text-emerald-700">
                        <span>Espèces:</span>
                        <span className="font-medium">{walletStats.paymentMethodBreakdown.cash_on_delivery.toLocaleString('fr-FR')} F CFA</span>
                      </div>
                    )}
                    {walletStats.paymentMethodBreakdown.airtel_money > 0 && (
                      <div className="flex justify-between text-xs text-emerald-700">
                        <span>Airtel Money:</span>
                        <span className="font-medium">{walletStats.paymentMethodBreakdown.airtel_money.toLocaleString('fr-FR')} F CFA</span>
                      </div>
                    )}
                    {walletStats.paymentMethodBreakdown.stripe > 0 && (
                      <div className="flex justify-between text-xs text-emerald-700">
                        <span>Stripe:</span>
                        <span className="font-medium">{walletStats.paymentMethodBreakdown.stripe.toLocaleString('fr-FR')} F CFA</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-blue-600">Dernière activité</p>
                  <div className="h-8 w-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  </div>
                </div>
                <p className="text-lg font-bold text-blue-900 mb-1">
                  {walletStats.lastTransaction ? new Date(walletStats.lastTransaction).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  }) : 'Aucune'}
                </p>
                <div className="flex items-center">
                  <CheckCircle2 className="h-3 w-3 text-blue-600 mr-1" />
                  <span className="text-xs text-blue-600 font-medium">Opération réussie</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-amber-600">Retraits disponibles</p>
                  <div className="h-8 w-8 bg-amber-500 rounded-full flex items-center justify-center">
                    <ArrowRight className="h-4 w-4 text-white" />
                  </div>
                </div>
                <p className="text-3xl font-bold text-amber-900 mb-1">
                  {Math.max(0, (walletStats.availableBalance || walletStats.totalBalance) - 1000).toLocaleString('fr-FR')} F CFA
                </p>
                <div className="flex items-center">
                  <Info className="h-3 w-3 text-amber-600 mr-1" />
                  <span className="text-xs text-amber-600 font-medium">Min. 1 000 F CFA</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Portefeuille actuel - Design professionnel */}
      {wallet && wallet.provider ? (
        <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-slate-50 hover:shadow-xl transition-all duration-300">
          <CardHeader className="pb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="relative">
                  <div className="h-16 w-16 bg-somba-primary rounded-2xl flex items-center justify-center shadow-lg">
                    <CreditCard className="h-8 w-8 text-white" />
                  </div>
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold text-slate-900">Portefeuille actif</CardTitle>
                  <CardDescription className="text-lg text-slate-600 mt-1">
                    {getProviderInfo(wallet.provider)?.label}
                  </CardDescription>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="space-y-3">
                <Label className="text-sm font-semibold text-slate-700 uppercase tracking-wide">Fournisseur</Label>
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="text-3xl">{getProviderInfo(wallet.provider)?.icon}</span>
                  <div>
                    <span className="font-semibold text-slate-900 text-lg">
                      {getProviderInfo(wallet.provider)?.label}
                    </span>
                    <p className="text-sm text-slate-500 mt-1">
                      Paiement mobile
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
                  Numéro de téléphone
                </Label>
                <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <span className="font-mono text-lg text-slate-900">
                    {showAccountNumber ? wallet.account : '••••••••••'}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAccountNumber(!showAccountNumber)}
                    className="hover:bg-slate-100"
                  >
                    {showAccountNumber ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-2 border-dashed border-slate-300 hover:border-slate-400 transition-all duration-300 hover:shadow-lg">
          <CardContent className="p-12 text-center">
            <div className="relative mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center mx-auto shadow-lg">
                <Plus className="h-10 w-10 text-slate-400" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <CreditCard className="h-4 w-4 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-slate-900 mb-3">Portefeuille non configuré</h3>
            <p className="text-slate-600 text-lg mb-8 max-w-md mx-auto leading-relaxed">
              Configurez votre portefeuille pour recevoir vos paiements et effectuer des retraits en toute sécurité.
            </p>
            <div className="space-y-4">
              <Button
                onClick={() => setActiveTab("add-account")}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-8 py-3 text-lg font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
              >
                <Plus className="h-5 w-5 mr-2" />
                Configurer mon portefeuille
              </Button>
              <p className="text-sm text-slate-500">
                Configuration sécurisée • 2 minutes seulement
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );



  const renderAddAccountTab = () => (
    <div className="space-y-6">
      {/* Configuration Mobile Money */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Configuration Portefeuille Mobile Money
          </CardTitle>
          <CardDescription>
            Configurez votre portefeuille mobile money pour gérer vos transactions. Tous les champs sont obligatoires.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="mobile_provider" className="text-sm font-medium">
                Fournisseur Mobile *
              </Label>
              <Select
                value={formData.bank_provider}
                onValueChange={(value) => handleInputChange('bank_provider', value)}
              >
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Choisissez un fournisseur mobile" />
                </SelectTrigger>
                <SelectContent>
                  {mobileProviders.map((provider) => (
                    <SelectItem key={provider.value} value={provider.value}>
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{provider.icon}</span>
                        <span>{provider.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone_number" className="text-sm font-medium">
                Numéro de téléphone *
              </Label>
              <Input
                id="phone_number"
                type="tel"
                placeholder="Ex: 069000000"
                value={formData.phone_number}
                onChange={(e) => handleInputChange('phone_number', e.target.value)}
                className="h-12"
              />
              <p className="text-xs text-gray-500">
                Numéro associé à votre compte mobile money
              </p>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Sauvegarde...
                </>
              ) : (
                <>
                  <Smartphone className="h-4 w-4 mr-2" />
                  Sauvegarder
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => setActiveTab("overview")}
            >
              Annuler
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Informations importantes pour Portefeuille Mobile Money */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900 mb-2">Informations importantes - Portefeuille Mobile Money</h4>
              <ul className="text-sm text-blue-700 space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  Assurez-vous que le numéro de téléphone correspond à votre portefeuille mobile money
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  Une vérification sera nécessaire avant de pouvoir effectuer des transactions
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  Les transactions sont sécurisées et instantanées
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  Vos informations sont sécurisées et chiffrées
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );


  return (
    <div className="space-y-6">
      {/* En-tête professionnel avec thème vert inspiré des retraits */}
      <div className="bg-somba-primary rounded-3xl p-8 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/20 to-green-500/20"></div>
        <div className="relative flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-4 mb-4">
              <div className="h-12 w-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm border border-white/20">
                <CreditCard className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-bold tracking-tight">Portefeuille</h1>
                <p className="text-emerald-100 text-lg mt-1">
                  Gestion professionnelle de vos finances
                </p>
              </div>
            </div>
            <div className="flex items-center gap-6 mt-6">
              <div className="flex items-center gap-2 bg-white/10 rounded-lg px-3 py-2 backdrop-blur-sm">
                <Zap className="h-5 w-5 text-white" />
                <span className="text-sm text-white font-medium">Transactions instantanées</span>
              </div>
            </div>
          </div>
          <div className="hidden lg:block">
            <div className="relative">
              <div className="w-24 h-24 bg-gradient-to-br from-white/10 to-white/5 rounded-2xl flex items-center justify-center backdrop-blur-sm border border-white/10">
                <CreditCard className="h-10 w-10 text-white" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-white rounded-full flex items-center justify-center border-2 border-emerald-600">
                <CheckCircle className="h-4 w-4 text-emerald-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation par onglets - Design professionnel */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-2 backdrop-blur-sm">
          <TabsList className="grid w-full grid-cols-2 bg-slate-50 p-1 h-auto gap-2">
            <TabsTrigger
              value="overview"
              className="flex items-center space-x-3 p-4 rounded-xl transition-all duration-300 hover:bg-white hover:shadow-md group"
              style={{
                background: activeTab === 'overview' ? 'linear-gradient(to right, #3b82f6, #2563eb)' : 'transparent',
                color: activeTab === 'overview' ? '#ffffff' : '#475569',
                boxShadow: activeTab === 'overview' ? '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' : 'none'
              }}
            >
              <div 
                className="p-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: activeTab === 'overview' ? 'rgba(255, 255, 255, 0.2)' : '#dbeafe'
                }}
              >
                <DollarSign 
                  className="h-5 w-5" 
                  style={{ color: activeTab === 'overview' ? '#ffffff' : '#2563eb' }}
                />
              </div>
              <div className="text-left">
                <p 
                  className="font-semibold"
                  style={{ color: activeTab === 'overview' ? '#ffffff' : '#475569' }}
                >
                  Vue d'ensemble
                </p>
                <p 
                  className="text-xs"
                  style={{ color: activeTab === 'overview' ? 'rgba(255, 255, 255, 0.8)' : '#64748b' }}
                >
                  Métriques et comptes
                </p>
              </div>
            </TabsTrigger>

            <TabsTrigger
              value="add-account"
              className="flex items-center space-x-3 p-4 rounded-xl transition-all duration-300 hover:bg-white hover:shadow-md group"
              style={{
                background: activeTab === 'add-account' ? 'linear-gradient(to right, #22c55e, #16a34a)' : 'transparent',
                color: activeTab === 'add-account' ? '#ffffff' : '#475569',
                boxShadow: activeTab === 'add-account' ? '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' : 'none'
              }}
            >
              <div 
                className="p-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: activeTab === 'add-account' ? 'rgba(255, 255, 255, 0.2)' : '#dcfce7'
                }}
              >
                <Plus 
                  className="h-5 w-5" 
                  style={{ color: activeTab === 'add-account' ? '#ffffff' : '#16a34a' }}
                />
              </div>
              <div className="text-left">
                <p 
                  className="font-semibold"
                  style={{ color: activeTab === 'add-account' ? '#ffffff' : '#475569' }}
                >
                  Gérer le portefeuille
                </p>
                <p 
                  className="text-xs"
                  style={{ color: activeTab === 'add-account' ? 'rgba(255, 255, 255, 0.8)' : '#64748b' }}
                >
                  Ajouter ou modifier
                </p>
              </div>
            </TabsTrigger>

          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-6">
          {renderOverviewTab()}
        </TabsContent>

        <TabsContent value="add-account" className="space-y-6">
          {renderAddAccountTab()}
        </TabsContent>

      </Tabs>
    </div>
  );
}