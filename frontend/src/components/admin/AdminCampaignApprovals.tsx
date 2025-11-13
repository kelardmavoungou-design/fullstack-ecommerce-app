import { useState, useEffect, useMemo } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Calendar,
  DollarSign,
  User,
  Store,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  Search,
  Filter,
  ImageOff,
  Trash2
} from 'lucide-react';
import { api } from '../../services/api';

interface PendingCampaign {
  id: number;
  shop_id: number;
  title: string;
  description: string;
  image: string;
  target_url: string;
  total_budget: number;
  paid_amount: number;
  payment_status: string;
  payment_method: string;
  start_date: string;
  end_date: string;
  submitted_at: string;
  status: string;
  action_type?: string;
  shop: {
    name: string;
    seller: {
      full_name: string;
      email: string;
    };
  };
}

export function AdminCampaignApprovals() {
  const [campaigns, setCampaigns] = useState<PendingCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCampaign, setSelectedCampaign] = useState<PendingCampaign | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'active' | 'rejected' | 'completed' | 'paused' | 'draft' | 'expired'>('all');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPendingCampaigns();
  }, []);

  const loadPendingCampaigns = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      
      // Load ALL campaigns (all statuses) for admin to manage
      const response = await api.get('/ad-campaigns/all-admin');
      setCampaigns(response.data.campaigns || []);
      
      if (isRefresh) {
        toast.success('Campagnes actualisées avec succès');
      }
    } catch (error: any) {
      console.error('Erreur lors du chargement des campagnes:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors du chargement des campagnes';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleApproveCampaign = async (campaignId: number) => {
    try {
      setProcessingIds(prev => new Set(prev).add(campaignId));
      const response = await api.put(`/ad-campaigns/${campaignId}/approve`);
      
      if (response.data.campaign) {
        toast.success('Campagne approuvée avec succès !');
        setCampaigns(prev => prev.filter(c => c.id !== campaignId));
        setSelectedCampaign(null);
        setShowApproveModal(false);
      }
    } catch (error: any) {
      console.error('Erreur lors de l\'approbation:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de l\'approbation');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(campaignId);
        return next;
      });
    }
  };

  const handleActivateCampaignAds = async (campaignId: number) => {
    try {
      setProcessingIds(prev => new Set(prev).add(campaignId));
      const response = await api.post(`/ad-campaigns/${campaignId}/activate-ads`);
      
      if (response.data.success) {
        toast.success('Publicités activées avec succès !');
        setCampaigns(prev => prev.filter(c => c.id !== campaignId));
        setSelectedCampaign(null);
      }
    } catch (error: any) {
      console.error('Erreur lors de l\'activation des publicités:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de l\'activation des publicités');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(campaignId);
        return next;
      });
    }
  };

  const handleRejectCampaign = async () => {
    if (!selectedCampaign) return;
    
    if (!rejectionReason.trim()) {
      toast.error('Veuillez indiquer une raison pour le rejet');
      return;
    }

    try {
      setProcessingIds(prev => new Set(prev).add(selectedCampaign.id));
      const response = await api.put(`/ad-campaigns/${selectedCampaign.id}/reject`, {
        rejection_reason: rejectionReason
      });
      
      if (response.data.campaign) {
        toast.success('Campagne rejetée. Le vendeur a été remboursé.');
        setCampaigns(prev => prev.filter(c => c.id !== selectedCampaign.id));
        setShowRejectModal(false);
        setSelectedCampaign(null);
        setRejectionReason('');
      }
    } catch (error: any) {
      console.error('Erreur lors du rejet:', error);
      toast.error(error.response?.data?.message || 'Erreur lors du rejet');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(selectedCampaign.id);
        return next;
      });
    }
  };

  const calculateDuration = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  const handleRefresh = () => {
    loadPendingCampaigns(true);
  };

  const handleGenerateMissingAds = async () => {
    try {
      setRefreshing(true);
      toast.loading('📢 Génération des publicités manquantes...');
      
      const response = await api.post('/ad-campaigns/generate-missing-ads');
      
      if (response.data.success) {
        toast.success(
          `✅ ${response.data.totalAdsCreated} publicité(s) créée(s) pour ${response.data.campaignsUpdated.length} campagne(s)`,
          { duration: 5000 }
        );
        
        // Reload campaigns to show updated data
        await loadPendingCampaigns();
      }
    } catch (error: any) {
      console.error('Erreur lors de la génération des publicités:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la génération des publicités');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDeleteCampaign = async () => {
    if (!selectedCampaign) return;

    try {
      setProcessingIds(prev => new Set(prev).add(selectedCampaign.id));
      const response = await api.delete(`/ad-campaigns/${selectedCampaign.id}/delete-admin`);
      
      if (response.data.success) {
        const refunded = response.data.refunded || 0;
        toast.success(
          `Campagne supprimée avec succès${refunded > 0 ? ` - Vendeur remboursé: ${refunded.toLocaleString('fr-FR')} F CFA` : ''}`,
          { duration: 5000 }
        );
        setCampaigns(prev => prev.filter(c => c.id !== selectedCampaign.id));
        setShowDeleteModal(false);
        setSelectedCampaign(null);
      }
    } catch (error: any) {
      console.error('Erreur lors de la suppression:', error);
      toast.error(error.response?.data?.message || 'Erreur lors de la suppression');
    } finally {
      setProcessingIds(prev => {
        const next = new Set(prev);
        next.delete(selectedCampaign.id);
        return next;
      });
    }
  };

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.style.display = 'none';
    const nextElement = e.currentTarget.nextElementSibling as HTMLElement;
    if (nextElement) {
      nextElement.classList.remove('hidden');
    }
  };

  // Filtered and searched campaigns
  const filteredCampaigns = useMemo(() => {
    return campaigns.filter(campaign => {
      // Filter by status
      if (filterStatus !== 'all') {
        if (campaign.status !== filterStatus) return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          campaign.title.toLowerCase().includes(query) ||
          campaign.shop.name.toLowerCase().includes(query) ||
          campaign.shop.seller.full_name.toLowerCase().includes(query) ||
          campaign.description?.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [campaigns, searchQuery, filterStatus]);

  // Get status badge color
  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-500 text-white';
      case 'approved':
        return 'bg-blue-500 text-white';
      case 'active':
        return 'bg-green-500 text-white';
      case 'rejected':
        return 'bg-red-500 text-white';
      case 'completed':
        return 'bg-gray-500 text-white';
      case 'paused':
        return 'bg-orange-500 text-white';
      case 'draft':
        return 'bg-gray-400 text-white';
      case 'expired':
        return 'bg-purple-500 text-white';
      default:
        return 'bg-gray-300 text-gray-800';
    }
  };

  // Get status label in French
  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'En attente';
      case 'approved':
        return 'Approuvée';
      case 'active':
        return 'Active';
      case 'rejected':
        return 'Rejetée';
      case 'completed':
        return 'Terminée';
      case 'paused':
        return 'En pause';
      case 'draft':
        return 'Brouillon';
      case 'expired':
        return 'Expirée';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {/* Header Skeleton */}
        <div className="bg-gray-200 animate-pulse rounded-xl h-32"></div>
        
        {/* Info Card Skeleton */}
        <div className="bg-gray-100 animate-pulse rounded-lg h-40"></div>
        
        {/* Campaign Cards Skeleton */}
        <div className="space-y-6">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border-2 rounded-lg p-6 animate-pulse">
              <div className="flex gap-6">
                <div className="w-48 h-48 bg-gray-200 rounded-lg"></div>
                <div className="flex-1 space-y-4">
                  <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                  <div className="h-10 bg-gray-200 rounded w-full mt-6"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-somba-primary rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Approbations de Campagnes</h1>
            <p className="text-orange-100">
              {filteredCampaigns.length} campagne{filteredCampaigns.length > 1 ? 's' : ''} {searchQuery || filterStatus !== 'all' ? 'trouvée(s)' : 'au total'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              onClick={handleGenerateMissingAds}
              disabled={refreshing}
              variant="outline"
              className="bg-green-500/10 border-green-500/30 text-white hover:bg-green-500/20"
              size="sm"
            >
              <CheckCircle className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Générer les pubs manquantes
            </Button>
            <Button
              onClick={handleRefresh}
              disabled={refreshing}
              variant="outline"
              className="bg-white/10 border-white/30 text-white hover:bg-white/20"
              size="sm"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Actualiser
            </Button>
            <div className="h-16 w-16 bg-white/20 rounded-full flex items-center justify-center">
              <Clock className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                type="text"
                placeholder="Rechercher par titre, boutique ou vendeur..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filter by Status */}
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
                className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-somba-accent"
              >
                <option value="all">Tous les statuts</option>
                <option value="pending">En attente</option>
                <option value="approved">Approuvées</option>
                <option value="active">Actives</option>
                <option value="paused">En pause</option>
                <option value="completed">Terminées</option>
                <option value="rejected">Rejetées</option>
                <option value="draft">Brouillons</option>
                <option value="expired">Expirées</option>
              </select>
            </div>
          </div>

          {/* Active Filters Display */}
          {(searchQuery || filterStatus !== 'all') && (
            <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
              <span>Filtres actifs:</span>
              {searchQuery && (
                <Badge variant="outline" className="gap-1">
                  Recherche: {searchQuery}
                  <button onClick={() => setSearchQuery('')} className="ml-1 hover:text-red-600">
                    ×
                  </button>
                </Badge>
              )}
              {filterStatus !== 'all' && (
                <Badge variant="outline" className="gap-1">
                  Statut: {getStatusLabel(filterStatus)}
                  <button onClick={() => setFilterStatus('all')} className="ml-1 hover:text-red-600">
                    ×
                  </button>
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <Card className="bg-red-50 border-red-200">
          <CardContent className="py-6">
            <div className="flex items-center gap-3 text-red-800">
              <AlertCircle className="h-5 w-5" />
              <div>
                <strong>Erreur de chargement:</strong>
                <p className="text-sm mt-1">{error}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-900">
              <strong>À propos de la gestion des campagnes :</strong>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Visualisez toutes les campagnes publicitaires de la plateforme</li>
                <li>Les campagnes <strong>en attente</strong> nécessitent votre approbation ou rejet</li>
                <li>Les campagnes <strong>approuvées</strong> peuvent nécessiter l'activation des publicités</li>
                <li>En cas de rejet, le montant sera automatiquement remboursé au vendeur</li>
                <li>Utilisez les filtres pour trouver rapidement des campagnes spécifiques</li>
                <li>Les vendeurs reçoivent des notifications temps réel pour chaque action</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campaigns List */}
      {filteredCampaigns.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            {searchQuery || filterStatus !== 'all' ? (
              <>
                <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune campagne trouvée</h3>
                <p className="text-gray-600">Essayez d'ajuster vos critères de recherche ou de filtre</p>
                <Button
                  onClick={() => {
                    setSearchQuery('');
                    setFilterStatus('all');
                  }}
                  variant="outline"
                  className="mt-4"
                >
                  Effacer les filtres
                </Button>
              </>
            ) : (
              <>
                <CheckCircle className="h-16 w-16 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune campagne</h3>
                <p className="text-gray-600">Aucune campagne publicitaire n'a encore été créée sur la plateforme.</p>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filteredCampaigns.map((campaign) => {
            const duration = calculateDuration(campaign.start_date, campaign.end_date);
            const isProcessing = processingIds.has(campaign.id);
            
            return (
              <Card key={campaign.id} className="hover:shadow-xl transition-shadow border-2">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-xl mb-2">{campaign.title}</CardTitle>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <div className="flex items-center gap-1">
                          <Store className="h-4 w-4" />
                          <span>{campaign.shop.name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="h-4 w-4" />
                          <span>{campaign.shop.seller.full_name}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4" />
                          <span>
                            Soumise le {new Date(campaign.submitted_at).toLocaleDateString('fr-FR')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <Badge className={getStatusBadgeClass(campaign.status)}>
                      {getStatusLabel(campaign.status)}
                      {campaign.status === 'approved' && campaign.action_type === 'activate_ads' && ' (Ads inactives)'}
                    </Badge>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Image Preview */}
                    <div className="lg:col-span-1">
                      <Label className="text-xs text-gray-500 mb-2 block">Aperçu de l'image</Label>
                      {campaign.image ? (
                        <div className="relative">
                          <img 
                            src={campaign.image} 
                            alt={campaign.title}
                            className="w-full h-48 object-cover rounded-lg border-2"
                            onError={handleImageError}
                          />
                          <div className="hidden w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center flex-col gap-2 border-2 border-dashed">
                            <ImageOff className="h-12 w-12 text-gray-400" />
                            <p className="text-gray-400 text-sm">Impossible de charger l'image</p>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                          <p className="text-gray-400">Aucune image</p>
                        </div>
                      )}
                    </div>

                    {/* Campaign Details */}
                    <div className="lg:col-span-2 space-y-4">
                      {/* Description */}
                      {campaign.description && (
                        <div>
                          <Label className="text-xs text-gray-500 mb-1 block">Description</Label>
                          <p className="text-sm text-gray-700">{campaign.description}</p>
                        </div>
                      )}

                      {/* Info Grid */}
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs text-gray-500 mb-1 block">URL de destination</Label>
                          <a 
                            href={campaign.target_url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:underline flex items-center gap-1"
                          >
                            Voir le lien <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>

                        <div>
                          <Label className="text-xs text-gray-500 mb-1 block">Période</Label>
                          <div className="flex items-center gap-1 text-sm">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span>{duration} jours</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            Du {new Date(campaign.start_date).toLocaleDateString('fr-FR')} au {new Date(campaign.end_date).toLocaleDateString('fr-FR')}
                          </p>
                        </div>

                        <div>
                          <Label className="text-xs text-gray-500 mb-1 block">Montant payé</Label>
                          <div className="flex items-center gap-1 text-sm font-semibold text-green-600">
                            <DollarSign className="h-4 w-4" />
                            <span>{campaign.paid_amount || campaign.total_budget} F CFA</span>
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            via {campaign.payment_method === 'wallet' ? 'Portefeuille' : campaign.payment_method}
                          </p>
                        </div>

                        <div>
                          <Label className="text-xs text-gray-500 mb-1 block">Statut du paiement</Label>
                          <Badge className="bg-green-100 text-green-800">
                            {campaign.payment_status === 'paid' ? 'Payé' : campaign.payment_status}
                          </Badge>
                        </div>
                      </div>

                      {/* Contact Info */}
                      <div className="bg-gray-50 rounded-lg p-3">
                        <Label className="text-xs text-gray-500 mb-1 block">Contact vendeur</Label>
                        <p className="text-sm">
                          <strong>{campaign.shop.seller.full_name}</strong> - {campaign.shop.seller.email}
                        </p>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3 pt-2">
                        {campaign.status === 'pending' ? (
                          <>
                            <Button 
                              onClick={() => {
                                setSelectedCampaign(campaign);
                                setShowApproveModal(true);
                              }}
                              disabled={isProcessing}
                              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              {isProcessing ? 'Traitement...' : 'Approuver'}
                            </Button>
                            
                            <Button 
                              onClick={() => {
                                setSelectedCampaign(campaign);
                                setShowRejectModal(true);
                              }}
                              disabled={isProcessing}
                              variant="outline"
                              className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Rejeter
                            </Button>
                          </>
                        ) : campaign.status === 'approved' && campaign.action_type === 'activate_ads' ? (
                          <Button 
                            onClick={() => handleActivateCampaignAds(campaign.id)}
                            disabled={isProcessing}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <CheckCircle className="h-4 w-4 mr-2" />
                            {isProcessing ? 'Activation...' : 'Activer les Publicités'}
                          </Button>
                        ) : (
                          <div className="flex-1 bg-gray-50 rounded-lg p-3 text-center text-sm text-gray-600">
                            {campaign.status === 'active' && 'Campagne active - Aucune action requise'}
                            {campaign.status === 'completed' && 'Campagne terminée'}
                            {campaign.status === 'rejected' && 'Campagne rejetée'}
                            {campaign.status === 'paused' && 'Campagne en pause'}
                            {campaign.status === 'draft' && 'Brouillon - En attente de paiement par le vendeur'}
                            {campaign.status === 'expired' && 'Campagne expirée'}
                          </div>
                        )}
                        
                        {/* Delete Button - Available for all campaigns */}
                        <Button
                          onClick={() => {
                            setSelectedCampaign(campaign);
                            setShowDeleteModal(true);
                          }}
                          disabled={isProcessing}
                          variant="outline"
                          className="border-red-300 text-red-600 hover:bg-red-50 px-3"
                          title="Supprimer la campagne"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Approve Confirmation Modal */}
      <Dialog open={showApproveModal} onOpenChange={setShowApproveModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approuver la campagne</DialogTitle>
            <DialogDescription>
              Confirmez-vous l'approbation de cette campagne publicitaire ?
            </DialogDescription>
          </DialogHeader>

          {selectedCampaign && (
            <div className="space-y-4 py-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold mb-2">{selectedCampaign.title}</h4>
                <p className="text-sm text-gray-600">Boutique: {selectedCampaign.shop.name}</p>
                <p className="text-sm text-gray-600">Budget: {selectedCampaign.paid_amount || selectedCampaign.total_budget} F CFA</p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800">
                  <strong>ℹ️ Information :</strong> Une fois approuvée, la campagne pourra être activée. Le vendeur sera notifié immédiatement.
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button 
              onClick={() => {
                setShowApproveModal(false);
                setSelectedCampaign(null);
              }} 
              variant="outline" 
              className="flex-1"
              disabled={selectedCampaign ? processingIds.has(selectedCampaign.id) : false}
            >
              Annuler
            </Button>
            <Button 
              onClick={() => selectedCampaign && handleApproveCampaign(selectedCampaign.id)} 
              className="flex-1 bg-green-600 hover:bg-green-700"
              disabled={selectedCampaign ? processingIds.has(selectedCampaign.id) : true}
            >
              {selectedCampaign && processingIds.has(selectedCampaign.id) ? 'Traitement...' : 'Confirmer l\'approbation'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Reject Modal */}
      <Dialog open={showRejectModal} onOpenChange={setShowRejectModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Rejeter la campagne</DialogTitle>
            <DialogDescription>
              Le montant de {selectedCampaign?.paid_amount || selectedCampaign?.total_budget} F CFA sera automatiquement remboursé au vendeur.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="rejection_reason">Raison du rejet *</Label>
              <Textarea
                id="rejection_reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Expliquez pourquoi cette campagne est rejetée (ex: Image non conforme, contenu inapproprié, etc.)"
                rows={4}
                className="mt-2"
              />
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Attention :</strong> Cette action est irréversible. Le vendeur sera notifié immédiatement par notification temps réel.
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Button 
              onClick={() => {
                setShowRejectModal(false);
                setRejectionReason('');
              }} 
              variant="outline" 
              className="flex-1"
              disabled={selectedCampaign ? processingIds.has(selectedCampaign.id) : false}
            >
              Annuler
            </Button>
            <Button 
              onClick={handleRejectCampaign} 
              className="flex-1 bg-red-500 hover:bg-red-700"
              disabled={(selectedCampaign ? processingIds.has(selectedCampaign.id) : false) || !rejectionReason.trim()}
            >
              {selectedCampaign && processingIds.has(selectedCampaign.id) ? 'Traitement...' : 'Confirmer le rejet'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-red-600 flex items-center gap-2">
              <Trash2 className="h-5 w-5" />
              Supprimer la campagne
            </DialogTitle>
            <DialogDescription>
              Cette action est irréversible. Tous les données et publicités associées seront supprimées.
            </DialogDescription>
          </DialogHeader>

          {selectedCampaign && (
            <div className="space-y-4 py-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold mb-2">{selectedCampaign.title}</h4>
                <p className="text-sm text-gray-600">Boutique: {selectedCampaign.shop.name}</p>
                <p className="text-sm text-gray-600">Vendeur: {selectedCampaign.shop.seller.full_name}</p>
                <p className="text-sm text-gray-600">Statut: <Badge className={getStatusBadgeClass(selectedCampaign.status)}>{getStatusLabel(selectedCampaign.status)}</Badge></p>
                {selectedCampaign.payment_status === 'paid' && (
                  <p className="text-sm text-green-600 font-semibold mt-2">
                    💰 Le vendeur sera automatiquement remboursé: {(selectedCampaign.paid_amount || selectedCampaign.total_budget).toLocaleString('fr-FR')} F CFA
                  </p>
                )}
              </div>

              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm text-red-800">
                  <strong>⚠️ Attention :</strong> Cette action supprimera définitivement:
                </p>
                <ul className="list-disc list-inside text-sm text-red-700 mt-2 space-y-1">
                  <li>La campagne publicitaire</li>
                  <li>Toutes les publicités associées</li>
                  <li>Les statistiques et impressions</li>
                  <li>L'historique de la campagne</li>
                </ul>
                <p className="text-sm text-red-800 mt-2">
                  Le vendeur sera notifié et remboursé si applicable.
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <Button 
              onClick={() => {
                setShowDeleteModal(false);
                setSelectedCampaign(null);
              }} 
              variant="outline" 
              className="flex-1"
              disabled={selectedCampaign ? processingIds.has(selectedCampaign.id) : false}
            >
              Annuler
            </Button>
            <Button 
              onClick={handleDeleteCampaign} 
              className="flex-1 bg-white text-red-600 hover:bg-red-600 hover:text-white border border-red-600"
              disabled={selectedCampaign ? processingIds.has(selectedCampaign.id) : true}
            >
              {selectedCampaign && processingIds.has(selectedCampaign.id) ? 'Suppression...' : 'Confirmer la suppression'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
