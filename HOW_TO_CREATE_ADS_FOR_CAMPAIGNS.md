# How to Create Ads for Campaigns - Complete Guide

## Understanding the SOMBAGO Ad System

### Key Concepts

**Campaign vs Ads:**
- A **Campaign** is a container/wrapper for advertising efforts
  - Has budget, dates, status, payment info
  - Represents the business/seller's advertising initiative
  
- **Ads** are the actual content that displays to users
  - Each campaign can contain multiple ads (1-10+ ads)
  - Ads are what appear in the homepage slider, sidebars, etc.
  - Without ads, an approved campaign won't display anywhere

**Status Flow:**
```
Campaign: draft → pending → approved → active → expired/completed
Ads:      draft → pending → approved → active → expired/completed
```

## Method 1: Create Ads via Script (COMPLETED ✅)

I've already created ads for your campaigns using a script.

### What Was Done:

**Script:** `backend/create-ads-for-campaigns.js`

**Results:**
- Campaign #3 "PROMOOOO": Created 3 ads (IDs: 7, 8, 9)
- Campaign #4 "LAST TRY": Created 3 ads (IDs: 10, 11, 12)

**Ad Details for Each Campaign:**
1. Main offer ad (home placement)
2. Gift/special offer ad (home placement)
3. "Last days" urgency ad (sidebar placement)

All ads created with:
- Status matching the campaign status (approved/active)
- `is_active` flag matching campaign status
- Target audience: ages 18-65
- Cost model: CPC (Cost Per Click) at 50 F CFA per click
- Default images (placeholder URLs)

### To Run the Script Again:

```bash
cd backend
node create-ads-for-campaigns.js
```

This will automatically create 3 ads for any campaign that currently has 0 ads.

## Method 2: Create Ads via API Endpoint

### Endpoint:
```
POST /api/ad-campaigns/:campaignId/ads
```

### Request Body:
```json
{
  "title": "Ad Title Here",
  "content": "Ad description/content here",
  "image": "https://example.com/image.jpg",
  "target_url": "http://localhost:5173/shop/123",
  "target_age_min": 18,
  "target_age_max": 65,
  "target_regions": ["Pointe-Noire", "MPAKA"],
  "target_categories": ["Électronique", "Mode"],
  "placement": "home",
  "cost_model": "cpc",
  "cost_per_click": 50.0,
  "cost_per_impression": null
}
```

### Example Using cURL:

```bash
curl -X POST http://localhost:4000/api/ad-campaigns/3/ads \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "title": "🔥 Super Promotion!",
    "content": "Ne manquez pas cette offre exceptionnelle!",
    "image": "https://via.placeholder.com/1200x600/FF6347/FFFFFF?text=Promotion",
    "target_url": "http://localhost:5173",
    "placement": "home",
    "cost_model": "cpc",
    "cost_per_click": 50.0
  }'
```

### Placement Options:
- `home` - Homepage vertical slider (most visible)
- `sidebar` - Sidebar ads
- `category` - Category page ads
- `product` - Product page ads
- `search` - Search results ads

### Cost Models:
- `cpc` - Cost Per Click (you pay when user clicks)
- `cpm` - Cost Per Mille/1000 impressions (you pay per 1000 views)
- `cpa` - Cost Per Action (you pay when user completes action)

## Method 3: Add UI to Frontend (Future Enhancement)

Currently, the seller dashboard doesn't have a UI to create ads. You would need to add:

### Recommended Implementation:

1. **Add "Manage Ads" button** in `SellerAdvertisingManagement.tsx`:
   ```typescript
   <Button onClick={() => setShowAdsModal(true)}>
     <Plus className="h-4 w-4 mr-2" />
     Gérer les Publicités
   </Button>
   ```

2. **Create ads management modal** with fields for:
   - Ad title (required)
   - Ad content/description
   - Image upload
   - Target URL
   - Placement selection
   - Audience targeting (age, regions, categories)

3. **Connect to API endpoint** to create/update/delete ads

This would allow sellers to manage their ads directly from the dashboard without using scripts or API calls.

## Current Campaign Status

As of script execution:

| Campaign | Title | Status | Ads Count | Active Ads |
|----------|-------|--------|-----------|------------|
| #1 | Grande promotion ?? seriosly ? | approved | 3 | 3 ✅ |
| #2 | Promotion Flash - Test Publicité Active | active | 3 | 3 ✅ |
| #3 | PROMOOOO | approved | 3 | 0 (will activate Nov 25, 2025) |
| #4 | LAST TRY | approved | 3 | 0 (will activate Oct 24, 2025) |

## Why Some Campaigns Show But Don't Activate

**Campaign #3 & #4 ads are in 'approved' status** (not 'active') because:
- Their parent campaigns are 'approved' (not 'active')
- Campaigns become 'active' when their start_date arrives
- Ads inherit the campaign's status

**Automatic Activation:**
The system has auto-activation logic in `backend/services/adService.js`:
- Function: `updateCampaignStatuses()`
- Checks for approved campaigns whose start_date has arrived
- Updates campaign to 'active' and activates all its ads

**Manual Activation:**
You can manually activate campaigns through the admin dashboard:
1. Go to Admin Dashboard → Campaigns
2. Find the approved campaign
3. Click "Activate" or the campaign will auto-activate on its start date

## Troubleshooting

### ✅ Ads Created But Not Showing on Homepage

**Check:**
1. Campaign status is 'active' (not just 'approved')
2. Ads have `is_active = true` and `status = 'active'`
3. Campaign start_date ≤ current date
4. Campaign end_date ≥ current date
5. Ad placement is set to 'home'

**Run verification script:**
```bash
cd backend
node check-approved-campaigns.js
```

### ✅ Campaign Approved But No Ads

**Solution:** Run the ad creation script:
```bash
cd backend
node create-ads-for-campaigns.js
```

### ✅ Need to Activate Campaigns Manually

**Run activation script:**
```bash
cd backend
node activate-ready-campaigns.js
```

## Best Practices

### Creating Effective Ads:

1. **Use 3-5 ads per campaign** for variety
2. **Different placements** - Mix home, sidebar, and category placements
3. **Compelling titles** - Use emojis, urgency, clear value proposition
4. **High-quality images** - 1200x600px recommended for home placement
5. **Clear target URL** - Link directly to product/shop/offer page
6. **Audience targeting** - Narrow down age, location for better results

### Ad Content Examples:

**Urgency Ad:**
```
Title: "🔥 Dernières 24h - 50% de Réduction!"
Content: "Ne laissez pas passer cette chance ! Stock limité."
```

**Value Proposition:**
```
Title: "✨ Livraison Gratuite - Commandez Maintenant"
Content: "Profitez de la livraison gratuite sur tous nos produits."
```

**New Products:**
```
Title: "🎁 Nouveautés Exclusives - Découvrez-les"
Content: "Soyez les premiers à découvrir nos nouveaux arrivages."
```

## Scripts Reference

All scripts are located in `backend/` directory:

- `create-ads-for-campaigns.js` - Creates ads for campaigns without any
- `check-approved-campaigns.js` - Verifies campaign and ad status
- `activate-ready-campaigns.js` - Manually activates campaigns ready to go live
- `test-campaign-approval.js` - Tests the approval workflow

## Related Files

**Backend:**
- `backend/controllers/adCampaignController.js` - Campaign and ad API logic
- `backend/services/adService.js` - Ad serving and auto-activation
- `backend/routes/adCampaignRoutes.js` - API route definitions

**Frontend:**
- `frontend/src/components/SellerAdvertisingManagement.tsx` - Seller ad management UI
- `frontend/src/components/CampaignManagement.tsx` - Campaign display component
- `frontend/src/components/VerticalSlider.tsx` - Homepage ad slider
- `frontend/src/services/adService.ts` - Ad API calls

**Database:**
- Table: `ad_campaigns` - Campaign data
- Table: `ads` - Individual ad data

## Next Steps

1. ✅ **Ads Created** - All campaigns now have ads
2. ⏳ **Wait for Activation** - Campaigns #3 & #4 will activate on their start dates
3. 🔄 **Or Manually Activate** - Use admin dashboard or activation script
4. 📊 **Monitor Performance** - Check campaign stats in seller dashboard
5. 🎨 **Future Enhancement** - Add UI for sellers to create/manage ads directly

---

**Note:** The ad creation has been completed successfully. All your campaigns now have ads. Campaign #1 is already displaying on the homepage because it has active ads. Campaigns #3 and #4 will activate automatically when their start dates arrive.
