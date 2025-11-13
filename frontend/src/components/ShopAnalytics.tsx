import React, { useState, useEffect } from 'react';
import { 
  Star, 
  MapPin, 
  Phone, 
  Clock, 
  ShoppingBag, 
  Eye,
  Heart,
  Share2,
  Award,
  TrendingUp,
  Users,
  Package,
  BarChart3,
  PieChart,
  Activity,
  Calendar,
  DollarSign,
  Target,
  Zap
} from 'lucide-react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface ShopAnalyticsProps {
  shopId: number;
  shopName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface AnalyticsData {
  overview: {
    totalViews: number;
    totalVisitors: number;
    conversionRate: number;
    averageSessionDuration: string;
    bounceRate: number;
    revenue: number;
    orders: number;
    products: number;
  };
  traffic: {
    daily: { date: string; views: number; visitors: number }[];
    weekly: { week: string; views: number; visitors: number }[];
    monthly: { month: string; views: number; visitors: number }[];
  };
  products: {
    topSelling: { id: number; name: string; sales: number; revenue: number }[];
    categories: { name: string; count: number; revenue: number }[];
  };
  demographics: {
    ageGroups: { range: string; percentage: number }[];
    locations: { city: string; percentage: number }[];
    devices: { type: string; percentage: number }[];
  };
}

export function ShopAnalytics({ 
  shopId, 
  shopName, 
  isOpen, 
  onClose 
}: ShopAnalyticsProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');

  useEffect(() => {
    if (isOpen) {
      loadAnalytics();
    }
  }, [isOpen, shopId, timeRange]);

  const loadAnalytics = async () => {
    setLoading(true);
    try {
      // Simuler le chargement des données d'analytics
      // Dans un vrai projet, vous feriez un appel API ici
      const mockData: AnalyticsData = {
        overview: {
          totalViews: 15420,
          totalVisitors: 8930,
          conversionRate: 3.2,
          averageSessionDuration: '2m 34s',
          bounceRate: 45.6,
          revenue: 2450000,
          orders: 156,
          products: 89
        },
        traffic: {
          daily: [
            { date: '2024-01-01', views: 120, visitors: 89 },
            { date: '2024-01-02', views: 145, visitors: 102 },
            { date: '2024-01-03', views: 98, visitors: 67 },
            { date: '2024-01-04', views: 167, visitors: 123 },
            { date: '2024-01-05', views: 189, visitors: 145 },
            { date: '2024-01-06', views: 201, visitors: 156 },
            { date: '2024-01-07', views: 178, visitors: 134 }
          ],
          weekly: [
            { week: 'Semaine 1', views: 890, visitors: 567 },
            { week: 'Semaine 2', views: 1023, visitors: 678 },
            { week: 'Semaine 3', views: 1156, visitors: 789 },
            { week: 'Semaine 4', views: 1089, visitors: 723 }
          ],
          monthly: [
            { month: 'Janvier', views: 4200, visitors: 2890 },
            { month: 'Février', views: 4800, visitors: 3200 },
            { month: 'Mars', views: 5200, visitors: 3450 },
            { month: 'Avril', views: 4900, visitors: 3120 }
          ]
        },
        products: {
          topSelling: [
            { id: 1, name: 'iPhone 15 Pro Max', sales: 45, revenue: 450000 },
            { id: 2, name: 'MacBook Air M2', sales: 23, revenue: 690000 },
            { id: 3, name: 'AirPods Pro 2', sales: 67, revenue: 201000 },
            { id: 4, name: 'iPad Air', sales: 34, revenue: 408000 },
            { id: 5, name: 'Apple Watch Series 9', sales: 28, revenue: 280000 }
          ],
          categories: [
            { name: 'Électronique', count: 45, revenue: 1800000 },
            { name: 'Accessoires', count: 23, revenue: 450000 },
            { name: 'Informatique', count: 12, revenue: 200000 }
          ]
        },
        demographics: {
          ageGroups: [
            { range: '18-24', percentage: 25 },
            { range: '25-34', percentage: 35 },
            { range: '35-44', percentage: 22 },
            { range: '45-54', percentage: 12 },
            { range: '55+', percentage: 6 }
          ],
          locations: [
            { city: 'Pointe-Noire', percentage: 45 },
            { city: 'Yamoussoukro', percentage: 15 },
            { city: 'Bouaké', percentage: 12 },
            { city: 'San-Pédro', percentage: 8 },
            { city: 'Autres', percentage: 20 }
          ],
          devices: [
            { type: 'Mobile', percentage: 65 },
            { type: 'Desktop', percentage: 25 },
            { type: 'Tablet', percentage: 10 }
          ]
        }
      };
      
      setAnalytics(mockData);
    } catch (error) {
      console.error('Erreur lors du chargement des analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-screen items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 transition-opacity" />
          <div className="relative w-full max-w-6xl bg-white rounded-xl shadow-2xl">
            <div className="p-6">
              <div className="animate-pulse space-y-4">
                <div className="h-8 bg-gray-200 rounded w-1/3"></div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[...Array(8)].map((_, i) => (
                    <div key={i} className="h-24 bg-gray-200 rounded"></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Overlay */}
        <div 
          className="fixed inset-0 bg-black/50 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-6xl bg-white rounded-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <div className="flex items-center space-x-3">
              <BarChart3 className="h-6 w-6 text-somba-accent" />
              <div>
                <h2 className="text-2xl font-bold text-somba-primary">Analytics de la boutique</h2>
                <p className="text-sm text-gray-600">{shopName}</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Select value={timeRange} onValueChange={setTimeRange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">7 jours</SelectItem>
                  <SelectItem value="30d">30 jours</SelectItem>
                  <SelectItem value="90d">90 jours</SelectItem>
                  <SelectItem value="1y">1 an</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 max-h-96 overflow-y-auto">
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
                <TabsTrigger value="traffic">Trafic</TabsTrigger>
                <TabsTrigger value="products">Produits</TabsTrigger>
                <TabsTrigger value="demographics">Démographie</TabsTrigger>
              </TabsList>

              {/* Vue d'ensemble */}
              <TabsContent value="overview" className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Vues totales</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.totalViews.toLocaleString()}</p>
                        </div>
                        <Eye className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Visiteurs</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.totalVisitors.toLocaleString()}</p>
                        </div>
                        <Users className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Taux de conversion</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.conversionRate}%</p>
                        </div>
                        <Target className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Revenus</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.revenue.toLocaleString()} F</p>
                        </div>
                        <DollarSign className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Commandes</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.orders}</p>
                        </div>
                        <ShoppingBag className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Produits</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.products}</p>
                        </div>
                        <Package className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Durée moyenne</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.averageSessionDuration}</p>
                        </div>
                        <Clock className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-600">Taux de rebond</p>
                          <p className="text-2xl font-bold text-somba-primary">{analytics.overview.bounceRate}%</p>
                        </div>
                        <Activity className="h-8 w-8 text-somba-accent" />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Trafic */}
              <TabsContent value="traffic" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Vues quotidiennes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analytics.traffic.daily.map((day, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{day.date}</span>
                            <div className="flex items-center space-x-4">
                              <span className="text-sm font-medium">{day.views} vues</span>
                              <span className="text-sm text-gray-500">{day.visitors} visiteurs</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Vues hebdomadaires</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analytics.traffic.weekly.map((week, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{week.week}</span>
                            <div className="flex items-center space-x-4">
                              <span className="text-sm font-medium">{week.views} vues</span>
                              <span className="text-sm text-gray-500">{week.visitors} visiteurs</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Produits */}
              <TabsContent value="products" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Meilleures ventes</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {analytics.products.topSelling.map((product, index) => (
                          <div key={product.id} className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <Badge className="bg-somba-accent text-white">#{index + 1}</Badge>
                              <span className="text-sm font-medium">{product.name}</span>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium">{product.sales} ventes</div>
                              <div className="text-xs text-gray-500">{product.revenue.toLocaleString()} F</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Catégories</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {analytics.products.categories.map((category, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm font-medium">{category.name}</span>
                            <div className="text-right">
                              <div className="text-sm font-medium">{category.count} produits</div>
                              <div className="text-xs text-gray-500">{category.revenue.toLocaleString()} F</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              {/* Démographie */}
              <TabsContent value="demographics" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Groupes d'âge</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analytics.demographics.ageGroups.map((group, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{group.range} ans</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-20 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-somba-accent h-2 rounded-full" 
                                  style={{ width: `${group.percentage}%` }}
                                ></div>
                              </div>
                              <span className="text-sm font-medium">{group.percentage}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Localisation</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analytics.demographics.locations.map((location, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{location.city}</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-20 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-somba-accent h-2 rounded-full" 
                                  style={{ width: `${location.percentage}%` }}
                                ></div>
                              </div>
                              <span className="text-sm font-medium">{location.percentage}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Appareils</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {analytics.demographics.devices.map((device, index) => (
                          <div key={index} className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{device.type}</span>
                            <div className="flex items-center space-x-2">
                              <div className="w-20 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-somba-accent h-2 rounded-full" 
                                  style={{ width: `${device.percentage}%` }}
                                ></div>
                              </div>
                              <span className="text-sm font-medium">{device.percentage}%</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
}
