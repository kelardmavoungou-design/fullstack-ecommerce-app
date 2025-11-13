import React, { useState, useEffect } from 'react';
import { 
  Package, 
  CheckCircle, 
  XCircle, 
  Clock, 
  User, 
  MapPin, 
  Phone,
  Calendar,
  AlertTriangle,
  CheckSquare,
  XSquare,
  History,
  RefreshCw
} from 'lucide-react';

interface PendingApproval {
  id: number;
  deliveryId: number;
  productId: number;
  product: {
    id: number;
    name: string;
    price: number;
    image?: string;
  };
  shop: {
    id: number;
    name: string;
    address?: string;
    phone?: string;
  };
  deliveryPerson: {
    id: number;
    full_name: string;
    phone_number?: string;
    email?: string;
  };
  status: string;
  notes?: string;
  createdAt: string;
}

interface ApprovalHistory {
  id: number;
  productName: string;
  productPrice: number;
  deliveryPerson: {
    full_name: string;
    phone_number?: string;
  };
  status: string;
  approved: boolean;
  approvedAt?: string;
  rejectionReason?: string;
  collectedAt?: string;
}

interface SellerApprovalDashboardProps {
  onLogout?: () => void;
}

const SellerApprovalDashboard: React.FC<SellerApprovalDashboardProps> = ({ onLogout }) => {
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);
  const [approvalHistory, setApprovalHistory] = useState<ApprovalHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [rejectionReason, setRejectionReason] = useState('');
  const [approvalRequest, setApprovalRequest] = useState<any>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<PendingApproval | null>(null);

  useEffect(() => {
    loadPendingApprovals();
  }, []);

  const loadPendingApprovals = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      
      if (!token) {
        console.error('Token non trouvé');
        return;
      }

      const response = await fetch('/api/seller/approvals/pending', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPendingApprovals(data.data || []);
      } else {
        console.error('Erreur lors du chargement des approbations');
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadApprovalHistory = async () => {
    try {
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      
      if (!token) {
        console.error('Token non trouvé');
        return;
      }

      const response = await fetch('/api/seller/approvals/history', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setApprovalHistory(data.data || []);
      } else {
        console.error('Erreur lors du chargement de l\'historique');
      }
    } catch (error) {
      console.error('Erreur:', error);
    }
  };

  const handleApprove = async (collectionId: number) => {
    try {
      setProcessing(collectionId);
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      
      if (!token) {
        console.error('Token non trouvé');
        return;
      }

      const response = await fetch('/api/seller/approvals/approve', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          collectionId,
          approved: true
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Approbation réussie:', data.message);
        loadPendingApprovals(); // Recharger la liste
      } else {
        const errorData = await response.json();
        console.error('Erreur lors de l\'approbation:', errorData.message);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (collectionId: number, reason: string) => {
    try {
      setProcessing(collectionId);
      const token = sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token');
      
      if (!token) {
        console.error('Token non trouvé');
        return;
      }

      const response = await fetch('/api/seller/approvals/approve', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          collectionId,
          approved: false,
          rejectionReason: reason
        })
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Rejet réussi:', data.message);
        loadPendingApprovals(); // Recharger la liste
        setShowRejectModal(false);
        setSelectedApproval(null);
        setRejectionReason('');
      } else {
        const errorData = await response.json();
        console.error('Erreur lors du rejet:', errorData.message);
      }
    } catch (error) {
      console.error('Erreur:', error);
    } finally {
      setProcessing(null);
    }
  };

  const openRejectModal = (approval: PendingApproval) => {
    setSelectedApproval(approval);
    setShowRejectModal(true);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('fr-FR');
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'XAF'
    }).format(price);
  };

  // Fonction pour gérer les notifications d'approbation en temps réel
  const handleApprovalRequest = (data: any) => {
    console.log('📨 Demande d\'approbation reçue:', data);
    setApprovalRequest(data);
  };

  // Fonction pour approuver directement depuis la notification
  const handleQuickApprove = async () => {
    if (!approvalRequest) return;
    
    try {
      setProcessing(approvalRequest.deliveryId);
      
      const response = await fetch(`http://localhost:4000/api/seller/approvals/approve/${approvalRequest.deliveryId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('somba_token') || localStorage.getItem('somba_token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          approved: true
        })
      });

      if (response.ok) {
        console.log('✅ Approbation rapide effectuée');
        setApprovalRequest(null);
        loadPendingApprovals(); // Recharger les données
      }
    } catch (error) {
      console.error('Erreur lors de l\'approbation rapide:', error);
    } finally {
      setProcessing(null);
    }
  };

  // Fonction pour rejeter directement depuis la notification
  const handleQuickReject = () => {
    if (!approvalRequest) return;
    setSelectedApproval({
      id: approvalRequest.deliveryId,
      deliveryId: approvalRequest.deliveryId,
      productId: 0,
      product: { id: 0, name: 'Commande complète', price: 0 },
      shop: { id: 0, name: approvalRequest.shopName },
      deliveryPerson: { id: 0, full_name: 'Livreur' },
      status: 'pending',
      createdAt: new Date().toISOString()
    });
    setApprovalRequest(null);
    setShowRejectModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-somba-primary" />
          <p className="text-gray-600">Chargement des approbations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <Package className="w-8 h-8 text-somba-primary mr-3" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Approbations de Livraison</h1>
                <p className="text-gray-600">Gérer les récupérations de colis par les livreurs</p>
              </div>
            </div>
            <button
              onClick={loadPendingApprovals}
              className="bg-somba-primary text-white px-4 py-2 rounded-lg hover:bg-somba-primary/90 transition-colors flex items-center"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Actualiser
            </button>
          </div>
        </div>
      </div>

      {/* Notification d'approbation en temps réel */}
      {approvalRequest && (
        <div className="bg-white shadow-lg border-l-4 border-orange-500 mx-4 mt-4 rounded-lg p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center mb-2">
                <AlertTriangle className="w-5 h-5 text-orange-500 mr-2" />
                <h3 className="text-lg font-semibold text-gray-900">Demande d'approbation urgente</h3>
              </div>
              <p className="text-gray-700 mb-3">
                Le livreur souhaite récupérer la commande <strong>#{approvalRequest.orderId}</strong> 
                de <strong>{approvalRequest.buyerName}</strong> 
                ({approvalRequest.shopName}).
              </p>
              <p className="text-sm text-gray-600 mb-4">
                Autorisez-vous la récupération de cette commande ?
              </p>
              <div className="flex space-x-3">
                <button
                  onClick={handleQuickApprove}
                  disabled={processing === approvalRequest.deliveryId}
                  className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {processing === approvalRequest.deliveryId ? (
                    <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                  ) : (
                    <CheckCircle className="w-4 h-4 mr-2" />
                  )}
                  Oui, autoriser
                </button>
                <button
                  onClick={handleQuickReject}
                  className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Non, rejeter
                </button>
                <button
                  onClick={() => setApprovalRequest(null)}
                  className="flex items-center px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Ignorer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white rounded-lg shadow-sm">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8 px-6">
              <button
                onClick={() => setActiveTab('pending')}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'pending'
                    ? 'border-somba-primary text-somba-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Clock className="w-4 h-4 inline mr-2" />
                En Attente ({pendingApprovals.length})
              </button>
              <button
                onClick={() => {
                  setActiveTab('history');
                  if (approvalHistory.length === 0) {
                    loadApprovalHistory();
                  }
                }}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'history'
                    ? 'border-somba-primary text-somba-primary'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <History className="w-4 h-4 inline mr-2" />
                Historique
              </button>
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'pending' && (
              <div>
                {pendingApprovals.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune approbation en attente</h3>
                    <p className="text-gray-600">Tous les colis ont été traités.</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {pendingApprovals.map((approval) => (
                      <div key={approval.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-4">
                              <Package className="w-5 h-5 text-somba-primary mr-2" />
                              <h3 className="text-lg font-semibold text-gray-900">{approval.product.name}</h3>
                              <span className="ml-3 bg-yellow-100 text-yellow-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                En attente
                              </span>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div className="flex items-center text-sm text-gray-600">
                                <User className="w-4 h-4 mr-2" />
                                <span><strong>Livreur:</strong> {approval.deliveryPerson.full_name}</span>
                              </div>
                              {approval.deliveryPerson.phone_number && (
                                <div className="flex items-center text-sm text-gray-600">
                                  <Phone className="w-4 h-4 mr-2" />
                                  <span>{approval.deliveryPerson.phone_number}</span>
                                </div>
                              )}
                              <div className="flex items-center text-sm text-gray-600">
                                <MapPin className="w-4 h-4 mr-2" />
                                <span><strong>Boutique:</strong> {approval.shop.name}</span>
                              </div>
                              <div className="flex items-center text-sm text-gray-600">
                                <Calendar className="w-4 h-4 mr-2" />
                                <span>{formatDate(approval.createdAt)}</span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="text-lg font-semibold text-somba-primary">
                                {formatPrice(approval.product.price)}
                              </div>
                            </div>
                          </div>

                          <div className="flex space-x-3 ml-6">
                            <button
                              onClick={() => handleApprove(approval.id)}
                              disabled={processing === approval.id}
                              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-colors"
                            >
                              {processing === approval.id ? (
                                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                              ) : (
                                <CheckSquare className="w-4 h-4 mr-2" />
                              )}
                              Approuver
                            </button>
                            <button
                              onClick={() => openRejectModal(approval)}
                              disabled={processing === approval.id}
                              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-colors"
                            >
                              <XSquare className="w-4 h-4 mr-2" />
                              Rejeter
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'history' && (
              <div>
                {approvalHistory.length === 0 ? (
                  <div className="text-center py-12">
                    <History className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun historique</h3>
                    <p className="text-gray-600">Aucune approbation n'a encore été traitée.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {approvalHistory.map((entry) => (
                      <div key={entry.id} className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-2">
                              <h4 className="font-semibold text-gray-900">{entry.productName}</h4>
                              <span className={`ml-3 text-xs font-medium px-2.5 py-0.5 rounded-full ${
                                entry.approved 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {entry.approved ? 'Approuvé' : 'Rejeté'}
                              </span>
                            </div>
                            <div className="text-sm text-gray-600">
                              <span><strong>Livreur:</strong> {entry.deliveryPerson.full_name}</span>
                              {entry.approvedAt && (
                                <span className="ml-4">
                                  <strong>Approuvé le:</strong> {formatDate(entry.approvedAt)}
                                </span>
                              )}
                            </div>
                            {entry.rejectionReason && (
                              <div className="text-sm text-red-600 mt-1">
                                <strong>Raison du rejet:</strong> {entry.rejectionReason}
                              </div>
                            )}
                          </div>
                          <div className="text-lg font-semibold text-somba-primary">
                            {formatPrice(entry.productPrice)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de rejet */}
      {showRejectModal && selectedApproval && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <div className="flex items-center mb-4">
              <AlertTriangle className="w-6 h-6 text-red-600 mr-2" />
              <h3 className="text-lg font-semibold text-gray-900">Rejeter la collection</h3>
            </div>
            
            <div className="mb-4">
              <p className="text-gray-600 mb-2">
                Vous êtes sur le point de rejeter la collection du produit:
              </p>
              <p className="font-semibold text-gray-900">{selectedApproval.product.name}</p>
            </div>

            <div className="mb-6">
              <label htmlFor="rejectionReason" className="block text-sm font-medium text-gray-700 mb-2">
                Raison du rejet *
              </label>
              <textarea
                id="rejectionReason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Expliquez pourquoi cette collection est rejetée..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                rows={3}
                required
              />
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedApproval(null);
                  setRejectionReason('');
                }}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => handleReject(selectedApproval.id, rejectionReason)}
                disabled={!rejectionReason.trim() || processing === selectedApproval.id}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {processing === selectedApproval.id ? 'Rejet...' : 'Rejeter'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SellerApprovalDashboard;
