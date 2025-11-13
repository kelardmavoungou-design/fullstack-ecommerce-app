import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { useAuth } from "./AuthContext";
import { toast } from "sonner";
import sellerService from "../services/sellerService";
import { 
  Wallet, 
  ArrowUpRight, 
  AlertCircle, 
  CheckCircle, 
  DollarSign, 
  Loader2,
  Clock,
  Smartphone,
  CreditCard,
  Shield,
  TrendingUp,
  History,
  Info,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Plus,
  Edit,
  Zap,
  Banknote,
  Timer
} from "lucide-react";

interface BankAccount {
  provider: string;
  account: string;
  verified: boolean;
  providerType: 'mobile' | 'bank';
  bankName?: string;
  accountNumber?: string;
  routingNumber?: string;
  accountHolderName?: string;
  phoneNumber?: string;
  createdAt?: string;
  lastUsed?: string;
}

interface WalletData {
  balance: number;
  available_balance?: number;
  pending_balance?: number;
  currency?: string;
  last_updated?: string;
}

interface Transaction {
  id: string;
  amount: number;
  type: 'withdrawal' | 'deposit';
  status: 'pending' | 'completed' | 'failed';
  method: 'mobile' | 'bank';
  provider: string;
  createdAt: string;
  completedAt?: string;
}

interface WithdrawalStats {
  totalWithdrawals: number;
  totalAmount: number;
  lastWithdrawal: string;
  averageWithdrawal: number;
}

export function WithdrawalManagement() {
   const { } = useAuth();
   const [bankAccount, setBankAccount] = useState<BankAccount | null>(null);
   const [walletData, setWalletData] = useState<WalletData | null>(null);
   const [loading, setLoading] = useState(true);
   const [withdrawing, setWithdrawing] = useState(false);
   const [amount, setAmount] = useState('');
   const [activeTab, setActiveTab] = useState("overview");
   const [showAccountNumber, setShowAccountNumber] = useState(false);
   const [selectedWithdrawalMethod, setSelectedWithdrawalMethod] = useState<'mobile' | 'bank'>('mobile');
   const [availableAccounts, setAvailableAccounts] = useState<BankAccount[]>([]);

   // Transaction history state
   const [transactions, setTransactions] = useState<any[]>([]);
   const [loadingTransactions, setLoadingTransactions] = useState(false);
   const [currentPage, setCurrentPage] = useState(1);
   const [totalPages, setTotalPages] = useState(1);

  // Charger les données
  useEffect(() => {
    loadData();
  }, []);

  // Charger les vraies transactions du portefeuille
  const loadTransactions = async (page = 1) => {
    try {
      setLoadingTransactions(true);
      const response = await fetch(`/api/seller/wallet/transactions?page=${page}&limit=10`, {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTransactions(data.transactions || []);
        setTotalPages(data.pagination?.pages || 1);
        setCurrentPage(page);
      } else {
        console.error('Erreur lors du chargement des transactions');
        setTransactions([]);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des transactions:', error);
      setTransactions([]);
    } finally {
      setLoadingTransactions(false);
    }
  };

  // Forcer le rechargement des données quand on change d'onglet
  useEffect(() => {
    if (activeTab === 'withdraw') {
      console.log('Tab changed to withdraw, reloading data...');
      loadData();
    } else if (activeTab === 'history' && transactions.length === 0) {
      loadTransactions(1);
    }
  }, [activeTab, transactions.length]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Charger les vraies données du portefeuille depuis wallet_balances
      const walletResponse = await fetch('/api/seller/wallet', {
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`
        }
      });

      if (walletResponse.ok) {
        const walletDataResponse = await walletResponse.json();
        console.log('👛 Données wallet reçues:', walletDataResponse);

        if (walletDataResponse.wallet) {
          setWalletData(walletDataResponse.wallet);
        }
      } else {
        // Fallback: Charger le profil vendeur pour obtenir le solde du portefeuille
        const profileResponse = await sellerService.getSellerProfile();
        if (profileResponse.success && profileResponse.data?.profile) {
          setWalletData({
            balance: profileResponse.data.profile.walletBalance || 0,
            available_balance: profileResponse.data.profile.walletBalance || 0,
            pending_balance: 0,
            currency: 'XAF'
          });
        }
      }

      // Charger les informations du compte bancaire
      const bankResponse = await sellerService.getBankAccount();
      console.log('Bank account API response:', bankResponse); // Debug log

      if (bankResponse.success && bankResponse.data?.bankAccount) {
        const account = bankResponse.data.bankAccount;
        console.log('Bank account loaded:', account); // Debug log
        setBankAccount(account);

        // Organiser les comptes par type
        const accounts: BankAccount[] = [];
        console.log('Account providerType:', account.providerType);
        console.log('Account data:', account);

        // Le compte est chargé mais providerType pourrait être undefined
        const providerType = account.providerType || 'mobile'; // Default to mobile if not set
        accounts.push({ ...account, providerType });
        setAvailableAccounts(accounts);
        console.log('Available accounts set:', accounts); // Debug log

        // Définir la méthode par défaut selon le compte configuré
        setSelectedWithdrawalMethod(account.providerType || 'mobile');
      } else {
        console.log('No bank account found - full response:', bankResponse); // Debug log
        console.log('Response data:', bankResponse.data); // Debug log
        console.log('Response success:', bankResponse.success); // Debug log
      }
    } catch (error) {
      console.error('Erreur lors du chargement des données:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdrawal = async () => {
    const withdrawalAmount = parseFloat(amount);
    const selectedAccount = availableAccounts.find(acc => acc.providerType === selectedWithdrawalMethod);
    const isMobileMoney = selectedWithdrawalMethod === 'mobile';
    const minAmount = isMobileMoney ? 1000 : 5000;
    const availableBalance = walletData?.available_balance || walletData?.balance || 0;

    if (!withdrawalAmount || withdrawalAmount <= 0) {
      toast.error("Veuillez saisir un montant valide");
      return;
    }

    if (withdrawalAmount > availableBalance) {
      toast.error("Solde insuffisant");
      return;
    }

    if (withdrawalAmount < minAmount) {
      toast.error(`Le montant minimum de retrait est de ${minAmount.toLocaleString()} FCFA`);
      return;
    }

    if (!selectedAccount) {
      toast.error("Configurez un compte mobile money dans les paramètres");
      return;
    }

    if (!selectedAccount.verified) {
      toast.error("Votre compte mobile money doit être vérifié");
      return;
    }

    try {
      setWithdrawing(true);
      const response = await sellerService.processWithdrawal(withdrawalAmount);

      if (response.success) {
        const providerText = getProviderInfo(selectedAccount.provider, selectedAccount.providerType).label;
        
        toast.success("Retrait initié avec succès !", {
          description: `Le montant sera envoyé à votre Mobile Money ${providerText}`
        });
        setAmount('');
        // Recharger le solde depuis le backend
        await loadData();
      } else {
        toast.error(response.error || "Erreur lors du retrait");
      }
    } catch (error) {
      console.error('Erreur lors du retrait:', error);
      toast.error("Erreur lors du retrait");
    } finally {
      setWithdrawing(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('fr-FR', {
      style: 'currency',
      currency: 'XAF',
      minimumFractionDigits: 0
    });
  };

  const getProviderInfo = (provider: string, type: 'mobile' | 'bank' = 'mobile') => {
    const mobileProviders: Record<string, { label: string; icon: string; color: string }> = {
      mtn_money: { label: 'MTN Mobile Money', icon: '🟡', color: 'text-yellow-600' },
      airtel_money: { label: 'Airtel Money', icon: '🔴', color: 'text-red-600' },
      orange_money: { label: 'Orange Money', icon: '🟠', color: 'text-orange-600' }
    };

    const bankProviders: Record<string, { label: string; icon: string; color: string }> = {
      bicis: { label: 'Banque Internationale du Congo (BICIS)', icon: '🏦', color: 'text-blue-600' },
      ecobank: { label: 'Ecobank', icon: '🏦', color: 'text-green-600' },
      rawbank: { label: 'Rawbank', icon: '🏦', color: 'text-purple-600' },
      societe_generale: { label: 'Société Générale', icon: '🏦', color: 'text-indigo-600' },
      bcc: { label: 'Banque Commerciale du Congo (BCC)', icon: '🏦', color: 'text-cyan-600' }
    };

    if (type === 'mobile') {
      return mobileProviders[provider] || { label: provider, icon: '📱', color: 'text-gray-600' };
    } else {
      return bankProviders[provider] || { label: provider, icon: '🏦', color: 'text-gray-600' };
    }
  };


  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-2 text-gray-600">Chargement...</span>
      </div>
    );
  }

  const withdrawalAmount = parseFloat(amount) || 0;

  // Mock data pour les statistiques et transactions
  const mockTransactions: Transaction[] = [
    {
      id: '1',
      amount: 50000,
      type: 'withdrawal',
      status: 'completed',
      method: 'mobile',
      provider: 'mtn_money',
      createdAt: '2024-01-15T10:30:00Z',
      completedAt: '2024-01-15T10:35:00Z'
    },
    {
      id: '2',
      amount: 25000,
      type: 'withdrawal',
      status: 'completed',
      method: 'mobile',
      provider: 'airtel_money',
      createdAt: '2024-01-10T14:20:00Z',
      completedAt: '2024-01-10T14:25:00Z'
    },
    {
      id: '3',
      amount: 75000,
      type: 'withdrawal',
      status: 'pending',
      method: 'bank',
      provider: 'bicis',
      createdAt: '2024-01-20T09:15:00Z'
    }
  ];

  const mockStats: WithdrawalStats = {
    totalWithdrawals: 12,
    totalAmount: 450000,
    lastWithdrawal: '2024-01-15',
    averageWithdrawal: 37500
  };

  const renderOverviewTab = () => (
    <div className="space-y-8">
      {/* En-tête dynamique avec solde disponible */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Centre de retraits</h2>
            <p className="text-gray-600 text-lg mb-4">Gérez vos retraits en toute sécurité</p>
            <div className="flex items-center gap-4">
              <div className="bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3 shadow-sm">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">Solde disponible</p>
                    <p className="text-xl font-bold text-gray-900">{formatCurrency(walletData?.available_balance || walletData?.balance || 0)}</p>
                  </div>
                </div>
              </div>
              <div className="hidden lg:flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-xl px-4 py-3 shadow-sm">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Prêt pour retrait</p>
                  <p className="text-sm text-gray-600">Disponible immédiatement</p>
                </div>
              </div>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-white rounded-xl px-4 py-2 shadow-sm">
            <Shield className="h-5 w-5 text-green-600" />
            <span className="text-sm font-medium text-gray-700">Sécurisé</span>
          </div>
        </div>
      </div>

       {/* Solde disponible */}
       <Card className="group hover:shadow-xl transition-all duration-300 border-0 shadow-lg bg-somba-primary">
         <CardContent className="p-6">
           <div className="flex items-center justify-between mb-4">
             <div className="p-3 bg-green-100 rounded-xl group-hover:bg-green-200 transition-colors">
               <Wallet className="h-6 w-6 text-green-600" />
             </div>

           </div>
           <div>
             <p className="text-sm font-medium text-white mb-1">Solde disponible</p>
             <p className="text-3xl font-bold text-white mb-2">
               {formatCurrency(walletData?.available_balance || walletData?.balance || 0)}
             </p>
             <p className="text-xs text-white">Prêt pour retrait</p>
           </div>
         </CardContent>
       </Card>

      {/* Options de retrait et compte configuré */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mobile Money Card */}
        <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300">
          <CardHeader className="pb-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-yellow-100 to-orange-100 rounded-xl">
                <Smartphone className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <CardTitle className="text-xl text-gray-900">Mobile Money</CardTitle>
                <CardDescription className="text-gray-600">Retraits instantanés et gratuits</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                <Zap className="h-5 w-5 text-green-600 flex-shrink-0" />
                <div>
                  <p className="font-medium text-green-900">Instantané</p>
                  <p className="text-sm text-green-700">Retrait immédiat sur votre mobile</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                <Shield className="h-5 w-5 text-purple-600 flex-shrink-0" />
                <div>
                  <p className="font-medium text-purple-900">Sécurisé</p>
                  <p className="text-sm text-purple-700">Garantie de sécurité</p>
                </div>
              </div>
            </div>
            <div className="pt-4 border-t border-gray-100">
              <p className="text-sm text-gray-600 mb-3">Fournisseurs supportés :</p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline" className="flex items-center gap-2">
                  <span className="text-lg">🟡</span>
                  MTN Money
                </Badge>
                <Badge variant="outline" className="flex items-center gap-2">
                  <span className="text-lg">🔴</span>
                  Airtel Money
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Compte configuré - Style Amazon */}
        {bankAccount ? (
        <Card className="border-0 shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-br from-white to-gray-50">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-4 bg-gradient-to-br from-blue-100 to-blue-200 rounded-2xl">
                  {bankAccount.providerType === 'mobile' ? (
                    <Smartphone className="h-8 w-8 text-blue-600" />
                  ) : (
                    <CreditCard className="h-8 w-8 text-blue-600" />
                  )}
                </div>
                <div>
                  <CardTitle className="text-2xl text-gray-900">Compte configuré</CardTitle>
                  <CardDescription className="text-lg text-gray-600">
                    {getProviderInfo(bankAccount.provider, bankAccount.providerType).label} • 
                    Configuré le {new Date().toLocaleDateString('fr-FR')}
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-3">
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="p-4 bg-gray-50 rounded-xl">
                  <Label className="text-sm font-semibold text-gray-700 mb-3 block">Fournisseur</Label>
                  <div className="flex items-center gap-4 p-3 bg-white rounded-lg border border-gray-200">
                    <span className="text-3xl">{getProviderInfo(bankAccount.provider, bankAccount.providerType).icon}</span>
                    <span className="font-semibold text-lg text-gray-900">
                      {getProviderInfo(bankAccount.provider, bankAccount.providerType).label}
                    </span>
                  </div>
                </div>
                <div className="p-4 bg-gray-50 rounded-xl">
                  <Label className="text-sm font-semibold text-gray-700 mb-3 block">
                    {bankAccount.providerType === 'mobile' ? 'Numéro de téléphone' : 'Numéro de compte'}
                  </Label>
                  <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200">
                    <span className="font-mono text-xl text-gray-900">
                      {showAccountNumber ? bankAccount.account : '••••••••••'}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAccountNumber(!showAccountNumber)}
                      className="hover:bg-gray-100"
                    >
                      {showAccountNumber ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </Button>
                  </div>
                </div>
              </div>
              
              <div className="space-y-6">
                
              </div>
            </div>
          </CardContent>
        </Card>
        ) : (
          <Card className="border-2 border-dashed border-gray-300 hover:border-blue-400 transition-all duration-300 hover:shadow-lg">
            <CardContent className="p-12 text-center">
              <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                <Plus className="h-10 w-10 text-gray-400" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">Aucun compte configuré</h3>
              <p className="text-gray-600 text-lg mb-8 max-w-md mx-auto">
                Configurez votre compte mobile money pour recevoir vos retraits en toute sécurité.
              </p>
              <Button 
                onClick={() => setActiveTab("withdraw")}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-lg"
              >
                <Plus className="h-5 w-5 mr-2" />
                Ajouter un compte
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );

  const renderWithdrawTab = () => {
    const selectedAccount = availableAccounts.find(acc => acc.providerType === selectedWithdrawalMethod);
    const isMobileMoney = selectedWithdrawalMethod === 'mobile';
    const isBankAccount = selectedWithdrawalMethod === 'bank';

    console.log('=== RENDER WITHDRAW TAB ===');
    console.log('Available accounts:', availableAccounts);
    console.log('Selected method:', selectedWithdrawalMethod);
    console.log('Selected account found:', selectedAccount);
    console.log('Bank account state:', bankAccount);
    console.log('===========================');

    return (
      <div className="space-y-6">
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-2xl">
                  <ArrowUpRight className="h-6 w-6" />
                  Effectuer un retrait
                </CardTitle>
                <CardDescription className="text-lg">
                  Saisissez le montant à retirer
                </CardDescription>
              </div>
              {/* Sélection de la méthode de retrait - Coin supérieur droit */}
              <div className="flex items-center gap-2">
                <Label className="text-sm font-medium text-gray-600">Méthode:</Label>
                <button
                  onClick={() => setSelectedWithdrawalMethod('mobile')}
                  className={`px-3 py-2 rounded-lg border transition-all duration-300 ${
                    selectedWithdrawalMethod === 'mobile'
                      ? 'border-yellow-400 bg-yellow-50 shadow-md'
                      : 'border-gray-200 hover:border-yellow-300 hover:bg-yellow-25'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Smartphone className={`h-4 w-4 ${
                      selectedWithdrawalMethod === 'mobile' ? 'text-yellow-600' : 'text-gray-600'
                    }`} />
                    <span className={`text-sm font-medium ${
                      selectedWithdrawalMethod === 'mobile' ? 'text-yellow-900' : 'text-gray-900'
                    }`}>
                      Mobile Money
                    </span>
                  </div>
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">

            {/* Informations du compte sélectionné */}
            {selectedAccount ? (
              <div className={`p-4 rounded-xl border ${
                isMobileMoney 
                  ? 'bg-yellow-50 border-yellow-200' 
                  : 'bg-blue-50 border-blue-200'
              }`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{getProviderInfo(selectedAccount.provider, selectedAccount.providerType).icon}</span>
                    <div>
                      <p className="font-semibold text-gray-900">
                        {getProviderInfo(selectedAccount.provider, selectedAccount.providerType).label}
                      </p>
                      <p className="text-sm text-gray-600">
                        {selectedAccount.providerType === 'mobile' ? 'Numéro' : 'Compte'}: 
                        <span className="font-mono ml-1">
                          {showAccountNumber ? selectedAccount.account : '••••••••••'}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge 
                      variant={selectedAccount.verified ? "default" : "secondary"}
                      className={`${
                        selectedAccount.verified 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {selectedAccount.verified ? (
                        <>
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Vérifié
                        </>
                      ) : (
                        <>
                          <AlertCircle className="h-3 w-3 mr-1" />
                          Non vérifié
                        </>
                      )}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAccountNumber(!showAccountNumber)}
                    >
                      {showAccountNumber ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center bg-gray-50 rounded-xl">
                <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-2">Aucun compte configuré</p>
                <p className="text-sm text-gray-400 mb-4">
                  Configurez un compte mobile money dans les paramètres.
                </p>
                <Button
                  onClick={() => window.location.href = '#/seller/dashboard?tab=bank-settings'}
                  variant="outline"
                  className="bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Configurer maintenant
                </Button>
              </div>
            )}

            {/* Saisie du montant */}
            <div className="space-y-4">
              <Label htmlFor="amount" className="text-lg font-semibold">Montant à retirer (FCFA)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="Ex: 50000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min={isMobileMoney ? "1000" : "5000"}
                max={walletData?.available_balance || walletData?.balance || 0}
                className="h-14 text-lg"
              />
              <p className="text-sm text-gray-500">
                Minimum: {isMobileMoney ? '1 000' : '5 000'} FCFA • Maximum: {formatCurrency(walletData?.available_balance || walletData?.balance || 0)}
              </p>
            </div>

            {/* Résumé du retrait */}
            {withdrawalAmount > 0 && (
              <div className={`p-6 rounded-xl border ${
                isMobileMoney 
                  ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' 
                  : 'bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200'
              }`}>
                <div className="flex justify-between items-center mb-3">
                  <span className={`text-lg font-semibold ${
                    isMobileMoney ? 'text-green-800' : 'text-blue-800'
                  }`}>
                    Montant à recevoir:
                  </span>
                  <span className={`text-2xl font-bold ${
                    isMobileMoney ? 'text-green-600' : 'text-blue-600'
                  }`}>
                    {formatCurrency(withdrawalAmount)}
                  </span>
                </div>
                <div className={`flex items-center gap-2 ${
                  isMobileMoney ? 'text-green-700' : 'text-blue-700'
                }`}>
                  {isMobileMoney ? (
                    <>
                      <Zap className="h-4 w-4" />
                      <span className="text-sm font-medium">Retrait 100% gratuit et instantané</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-medium">Délai: 1-3 jours ouvrés</span>
                    </>
                  )}
                </div>
              </div>
            )}

            <Button
              onClick={handleWithdrawal}
              disabled={withdrawing || !selectedAccount?.verified || withdrawalAmount < (isMobileMoney ? 1000 : 5000) || withdrawalAmount > (walletData?.available_balance || walletData?.balance || 0)}
              className={`w-full text-white h-14 text-lg font-semibold ${
                isMobileMoney 
                  ? 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600' 
                  : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800'
              }`}
              size="lg"
            >
              {withdrawing ? (
                <>
                  <Loader2 className="h-6 w-6 animate-spin mr-3" />
                  Traitement en cours...
                </>
              ) : (
                <>
                  {isMobileMoney ? <Smartphone className="h-6 w-6 mr-3" /> : <CreditCard className="h-6 w-6 mr-3" />}
                  Retirer {withdrawalAmount > 0 ? formatCurrency(withdrawalAmount) : ''}
                </>
              )}
            </Button>

            {/* Messages d'aide */}
            <div className={`rounded-xl p-4 ${
              isMobileMoney ? 'bg-yellow-50' : 'bg-blue-50'
            }`}>
              <div className="flex items-start gap-3">
                <Info className={`h-5 w-5 mt-0.5 flex-shrink-0 ${
                  isMobileMoney ? 'text-yellow-600' : 'text-blue-600'
                }`} />
                <div className="space-y-2">
                  <p className={`font-medium ${
                    isMobileMoney ? 'text-yellow-900' : 'text-blue-900'
                  }`}>
                    Informations importantes :
                  </p>
                  <ul className={`text-sm space-y-1 ${
                    isMobileMoney ? 'text-yellow-700' : 'text-blue-700'
                  }`}>
                    {isMobileMoney ? (
                      <>
                        <li>• Les retraits Mobile Money sont gratuits et instantanés</li>
                        <li>• Le montant arrive généralement dans les 5-10 minutes</li>
                        <li>• Assurez-vous que votre numéro est correct</li>
                      </>
                    ) : (
                      <>
                        <li>• Les retraits bancaires peuvent prendre 1-3 jours ouvrés</li>
                        <li>• Des frais bancaires peuvent s'appliquer</li>
                        <li>• Vérifiez que vos informations bancaires sont correctes</li>
                      </>
                    )}
                    <li>• En cas de problème, contactez le support</li>
                  </ul>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };


  const renderHistoryTab = () => {

    return (
      <div className="space-y-6">
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <History className="h-6 w-6" />
              Historique des retraits
            </CardTitle>
            <CardDescription className="text-lg">
              Consultez l'historique de tous vos retraits et transactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loadingTransactions ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">Chargement des transactions...</span>
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-12">
                <History className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 text-lg">Aucune transaction trouvée</p>
                <p className="text-gray-400 text-sm">Vos retraits et autres transactions apparaîtront ici</p>
              </div>
            ) : (
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${
                        transaction.type === 'withdrawal'
                          ? 'bg-red-100'
                          : transaction.type === 'credit'
                          ? 'bg-green-100'
                          : 'bg-blue-100'
                      }`}>
                        {transaction.type === 'withdrawal' ? (
                          <ArrowUpRight className="h-5 w-5 text-red-600" />
                        ) : transaction.type === 'credit' ? (
                          <DollarSign className="h-5 w-5 text-green-600" />
                        ) : (
                          <History className="h-5 w-5 text-blue-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">
                          {transaction.description}
                        </p>
                        <p className="text-sm text-gray-600">
                          {new Date(transaction.created_at).toLocaleDateString('fr-FR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                        {transaction.reference_id && (
                          <p className="text-xs text-gray-500 font-mono">
                            Réf: {transaction.reference_id}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-bold ${
                        transaction.type === 'withdrawal' ? 'text-red-600' :
                        transaction.type === 'credit' ? 'text-green-600' :
                        'text-gray-900'
                      }`}>
                        {transaction.type === 'withdrawal' ? '-' : '+'}
                        {formatCurrency(transaction.amount)}
                      </p>
                      <Badge
                        variant={transaction.status === 'completed' ? 'default' : 'secondary'}
                        className={`${
                          transaction.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : transaction.status === 'pending'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {transaction.status === 'completed' ? 'Terminé' :
                         transaction.status === 'pending' ? 'En cours' : 'Échoué'}
                      </Badge>
                      {transaction.payment_method && (
                        <p className="text-xs text-gray-500 mt-1">
                          {transaction.payment_method}
                        </p>
                      )}
                    </div>
                  </div>
                ))}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex justify-center items-center gap-2 mt-6">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadTransactions(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Précédent
                    </Button>
                    <span className="text-sm text-gray-600">
                      Page {currentPage} sur {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => loadTransactions(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Suivant
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête moderne */}
      <div className="bg-somba-primary from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Gestion des retraits</h1>
            <p className="text-blue-100 text-lg">
              Retirez vos gains en toute sécurité et simplicité
            </p>
          </div>
          <div className="hidden md:block">
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
              <Wallet className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation par onglets */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-2 backdrop-blur-sm">
          <TabsList className="grid w-full grid-cols-3 bg-slate-50 p-1 h-auto gap-2">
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
                <Wallet 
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
              value="withdraw"
              className="flex items-center space-x-3 p-4 rounded-xl transition-all duration-300 hover:bg-white hover:shadow-md group"
              style={{
                background: activeTab === 'withdraw' ? 'linear-gradient(to right, #22c55e, #16a34a)' : 'transparent',
                color: activeTab === 'withdraw' ? '#ffffff' : '#475569',
                boxShadow: activeTab === 'withdraw' ? '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' : 'none'
              }}
            >
              <div 
                className="p-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: activeTab === 'withdraw' ? 'rgba(255, 255, 255, 0.2)' : '#dcfce7'
                }}
              >
                <ArrowUpRight 
                  className="h-5 w-5" 
                  style={{ color: activeTab === 'withdraw' ? '#ffffff' : '#16a34a' }}
                />
              </div>
              <div className="text-left">
                <p 
                  className="font-semibold"
                  style={{ color: activeTab === 'withdraw' ? '#ffffff' : '#475569' }}
                >
                  Retirer
                </p>
                <p 
                  className="text-xs"
                  style={{ color: activeTab === 'withdraw' ? 'rgba(255, 255, 255, 0.8)' : '#64748b' }}
                >
                  Effectuer un retrait
                </p>
              </div>
            </TabsTrigger>

            <TabsTrigger
              value="history"
              className="flex items-center space-x-3 p-4 rounded-xl transition-all duration-300 hover:bg-white hover:shadow-md group"
              style={{
                background: activeTab === 'history' ? 'linear-gradient(to right, #a855f7, #9333ea)' : 'transparent',
                color: activeTab === 'history' ? '#ffffff' : '#475569',
                boxShadow: activeTab === 'history' ? '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' : 'none'
              }}
            >
              <div 
                className="p-3 rounded-xl transition-all duration-300"
                style={{
                  backgroundColor: activeTab === 'history' ? 'rgba(255, 255, 255, 0.2)' : '#f3e8ff'
                }}
              >
                <History 
                  className="h-5 w-5" 
                  style={{ color: activeTab === 'history' ? '#ffffff' : '#9333ea' }}
                />
              </div>
              <div className="text-left">
                <p 
                  className="font-semibold"
                  style={{ color: activeTab === 'history' ? '#ffffff' : '#475569' }}
                >
                  Historique
                </p>
                <p 
                  className="text-xs"
                  style={{ color: activeTab === 'history' ? 'rgba(255, 255, 255, 0.8)' : '#64748b' }}
                >
                  Transactions
                </p>
              </div>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-6">
          {renderOverviewTab()}
        </TabsContent>

        <TabsContent value="withdraw" className="space-y-6">
          {renderWithdrawTab()}
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          {renderHistoryTab()}
        </TabsContent>
      </Tabs>
    </div>
  );
}