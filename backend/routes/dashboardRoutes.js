const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Get dashboard metrics for sellers
router.get('/seller/metrics', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all shops for this seller
    const shops = await prisma.shop.findMany({
      where: { seller_id: userId },
      select: { id: true }
    });

    if (shops.length === 0) {
      return res.json({
        globalRevenue: 0,
        globalOrders: 0,
        conversionRate: 0,
        averageCart: 0,
        bestSales: [],
        salesBarometer: [],
        revenueEvolution: []
      });
    }

    const shopIds = shops.map(shop => shop.id);

    // 1. Calculate global revenue (sum of all order totals)
    const revenueResult = await prisma.order.aggregate({
      where: {
        shop_id: { in: shopIds },
        status: { in: ['paid', 'delivered'] }
      },
      _sum: {
        total: true
      }
    });

    const globalRevenue = Number(revenueResult._sum.total || 0);

    // 2. Calculate global orders (count of all orders)
    const globalOrders = await prisma.order.count({
      where: {
        shop_id: { in: shopIds }
      }
    });

    // 3. Calculate conversion rate (simplified - orders vs potential orders)
    // For now, we'll use a simple estimation: orders / (orders * 3) * 100
    const conversionRate = globalOrders > 0 ? (globalOrders / (globalOrders * 3)) * 100 : 0;

    // 4. Calculate average cart value
    const averageCart = globalOrders > 0 ? globalRevenue / globalOrders : 0;

    // 5. Get best selling products
    const bestSalesResult = await prisma.orderItem.groupBy({
      by: ['product_id'],
      where: {
        order: {
          shop_id: { in: shopIds },
          status: { in: ['paid', 'delivered'] }
        }
      },
      _sum: {
        quantity: true
      },
      _count: {
        order_id: true
      },
      orderBy: {
        _sum: {
          quantity: 'desc'
        }
      },
      take: 5
    });

    // Get product details for best sales
    const bestSales = [];
    for (const item of bestSalesResult) {
      const product = await prisma.product.findUnique({
        where: { id: item.product_id },
        select: { id: true, name: true, price: true, image: true }
      });

      if (product) {
        bestSales.push({
          id: product.id,
          name: product.name,
          price: product.price.toString(),
          sales: item._sum.quantity || 0,
          revenue: (product.price * (item._sum.quantity || 0)).toString()
        });
      }
    }

    // 6. Sales barometer (product and sales count)
    const salesBarometer = bestSales.map(product => ({
      product: product.name,
      sales: product.sales
    }));

    // 7. Revenue evolution (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const revenueEvolutionResult = await prisma.order.groupBy({
      by: ['created_at'],
      where: {
        shop_id: { in: shopIds },
        status: { in: ['paid', 'delivered'] },
        created_at: {
          gte: thirtyDaysAgo
        }
      },
      _sum: {
        total: true
      },
      orderBy: {
        created_at: 'asc'
      }
    });

    // Group by date and format for chart
    const revenueEvolutionMap = {};
    revenueEvolutionResult.forEach(item => {
      const date = item.created_at.toISOString().split('T')[0];
      if (!revenueEvolutionMap[date]) {
        revenueEvolutionMap[date] = 0;
      }
      revenueEvolutionMap[date] += Number(item._sum.total || 0);
    });

    const revenueEvolution = Object.entries(revenueEvolutionMap).map(([date, revenue]) => ({
      period: new Date(date).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' }),
      value: revenue,
      sales: 0 // Will be calculated if needed
    }));

    res.json({
      globalRevenue,
      globalOrders,
      conversionRate: Math.round(conversionRate * 100) / 100,
      averageCart: Math.round(averageCart * 100) / 100,
      bestSales,
      salesBarometer,
      revenueEvolution
    });

  } catch (error) {
    console.error('Error fetching dashboard metrics:', error);
    res.status(500).json({ message: 'Error fetching dashboard metrics' });
  }
});

module.exports = router;