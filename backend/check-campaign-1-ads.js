const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkCampaign1Ads() {
  try {
    console.log('🔍 Checking Campaign #1 and its ads...\n');

    // Get campaign #1 details
    const campaign = await prisma.adCampaign.findUnique({
      where: { id: 1 },
      include: {
        shop: {
          select: {
            name: true
          }
        },
        ads: true
      }
    });

    if (!campaign) {
      console.log('❌ Campaign #1 not found!');
      return;
    }

    console.log('📢 Campaign Details:');
    console.log(`   ID: ${campaign.id}`);
    console.log(`   Title: "${campaign.title}"`);
    console.log(`   Shop: ${campaign.shop.name}`);
    console.log(`   Status: ${campaign.status}`);
    console.log(`   Start Date: ${campaign.start_date}`);
    console.log(`   End Date: ${campaign.end_date}`);
    console.log(`   Total Budget: ${campaign.total_budget} F CFA`);
    console.log(`   Spent Budget: ${campaign.spent_budget} F CFA`);
    console.log(`   Payment Status: ${campaign.payment_status}`);
    console.log('');

    // Check if campaign is within date range
    const now = new Date();
    const isWithinDateRange = campaign.start_date <= now && campaign.end_date >= now;
    console.log(`✓ Date Range Check:`);
    console.log(`   Current Date: ${now.toISOString()}`);
    console.log(`   Within Range: ${isWithinDateRange ? '✅ YES' : '❌ NO'}`);
    console.log('');

    // Check budget
    const hasBudget = campaign.spent_budget < campaign.total_budget;
    console.log(`✓ Budget Check:`);
    console.log(`   Has Budget: ${hasBudget ? '✅ YES' : '❌ NO'}`);
    console.log(`   Remaining: ${campaign.total_budget - campaign.spent_budget} F CFA`);
    console.log('');

    // Check ads
    console.log(`📊 Ads (${campaign.ads.length} total):\n`);
    
    if (campaign.ads.length === 0) {
      console.log('❌ NO ADS FOUND! This is why the campaign is not displaying.');
      return;
    }

    campaign.ads.forEach((ad, index) => {
      console.log(`${index + 1}. Ad #${ad.id}: "${ad.title}"`);
      console.log(`   Status: ${ad.status}`);
      console.log(`   Is Active: ${ad.is_active}`);
      console.log(`   Placement: ${ad.placement}`);
      console.log(`   Image: ${ad.image}`);
      console.log(`   Target URL: ${ad.target_url}`);
      console.log(`   Cost Model: ${ad.cost_model}`);
      
      // Check if this ad would be selected
      const adIssues = [];
      if (ad.status !== 'active') adIssues.push(`Status is '${ad.status}' (should be 'active')`);
      if (!ad.is_active) adIssues.push('is_active is false');
      if (!ad.image) adIssues.push('No image');
      
      if (adIssues.length > 0) {
        console.log(`   ⚠️ ISSUES: ${adIssues.join(', ')}`);
      } else {
        console.log(`   ✅ AD IS GOOD!`);
      }
      console.log('');
    });

    // Simulate ad selection query
    console.log('🔬 Simulating Ad Selection Query for Homepage...\n');
    
    const selectableAds = await prisma.ad.findMany({
      where: {
        placement: 'home',
        is_active: true,
        campaign: {
          status: 'active',
          start_date: { lte: now },
          end_date: { gte: now }
        }
      },
      include: {
        campaign: {
          include: {
            shop: true
          }
        }
      }
    });

    console.log(`   Found ${selectableAds.length} selectable ad(s) for 'home' placement:`);
    selectableAds.forEach((ad, index) => {
      console.log(`   ${index + 1}. Ad #${ad.id} from Campaign "${ad.campaign.title}"`);
      console.log(`      Status: ${ad.status}, Active: ${ad.is_active}, Campaign Status: ${ad.campaign.status}`);
    });
    console.log('');

    // Check if campaign #1's ads are in the selectable list
    const campaign1AdsInList = selectableAds.filter(ad => ad.campaign_id === 1);
    if (campaign1AdsInList.length > 0) {
      console.log(`✅ SUCCESS! ${campaign1AdsInList.length} ad(s) from Campaign #1 are selectable!`);
      console.log(`   These should display on the homepage.`);
    } else {
      console.log('❌ PROBLEM: No ads from Campaign #1 are selectable!');
      console.log('\n🔧 Diagnosis:');
      
      if (campaign.status !== 'active') {
        console.log(`   • Campaign status is '${campaign.status}' - needs to be 'active'`);
      }
      if (!isWithinDateRange) {
        console.log(`   • Campaign is outside its date range`);
      }
      if (!hasBudget) {
        console.log(`   • Campaign has no remaining budget`);
      }
      
      const inactiveAds = campaign.ads.filter(ad => !ad.is_active);
      if (inactiveAds.length > 0) {
        console.log(`   • ${inactiveAds.length} ad(s) have is_active = false`);
      }
      
      const nonActiveStatusAds = campaign.ads.filter(ad => ad.status !== 'active');
      if (nonActiveStatusAds.length > 0) {
        console.log(`   • ${nonActiveStatusAds.length} ad(s) have status != 'active'`);
      }
      
      const nonHomeAds = campaign.ads.filter(ad => ad.placement !== 'home');
      if (nonHomeAds.length === campaign.ads.length) {
        console.log(`   • No ads have placement = 'home'`);
      }
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkCampaign1Ads();
