const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkBudgetWeights() {
  try {
    console.log('📊 Checking Campaign Budgets and Ad Selection Weights...\n');

    const now = new Date();

    // Get all active campaigns
    const campaigns = await prisma.adCampaign.findMany({
      where: {
        status: 'active',
        start_date: { lte: now },
        end_date: { gte: now }
      },
      include: {
        ads: {
          where: {
            placement: 'home',
            is_active: true
          }
        }
      }
    });

    console.log(`Found ${campaigns.length} active campaigns with active home ads:\n`);

    campaigns.forEach((campaign, index) => {
      const budgetRemaining = campaign.total_budget - campaign.spent_budget;
      const weight = Math.max(budgetRemaining / campaign.total_budget, 0.1);
      
      console.log(`${index + 1}. Campaign #${campaign.id}: "${campaign.title}"`);
      console.log(`   Total Budget: ${campaign.total_budget} F CFA`);
      console.log(`   Spent: ${campaign.spent_budget} F CFA`);
      console.log(`   Remaining: ${budgetRemaining} F CFA`);
      console.log(`   Percentage Remaining: ${(budgetRemaining / campaign.total_budget * 100).toFixed(1)}%`);
      console.log(`   Selection Weight: ${weight.toFixed(3)}`);
      console.log(`   Active Home Ads: ${campaign.ads.length}`);
      campaign.ads.forEach(ad => {
        console.log(`      - Ad #${ad.id}: "${ad.title}"`);
      });
      console.log('');
    });

    // Calculate total weight
    const totalWeight = campaigns.reduce((sum, c) => {
      const remaining = c.total_budget - c.spent_budget;
      return sum + Math.max(remaining / c.total_budget, 0.1);
    }, 0);

    console.log(`Total Weight: ${totalWeight.toFixed(3)}\n`);
    console.log('Selection Probability:');
    campaigns.forEach(campaign => {
      const budgetRemaining = campaign.total_budget - campaign.spent_budget;
      const weight = Math.max(budgetRemaining / campaign.total_budget, 0.1);
      const probability = (weight / totalWeight * 100);
      
      console.log(`   Campaign #${campaign.id}: ${probability.toFixed(1)}% chance per selection`);
    });

    console.log('\n💡 Note: The ad selection uses weighted random selection.');
    console.log('   Higher remaining budget = Higher chance of being selected.');
    console.log('   Each ad selection is independent, so results can vary.\n');

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkBudgetWeights();
