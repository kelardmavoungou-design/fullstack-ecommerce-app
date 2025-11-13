# Quick Start - Admin All Campaigns View

## 🚀 Getting Started

### Prerequisites
- Backend server running on port 4000
- Frontend running on port 5173
- Super Admin account credentials

### Step 1: Start the Backend
```bash
cd backend
npm start
```

### Step 2: Start the Frontend
```bash
cd frontend
npm run dev
```

### Step 3: Login as Super Admin
- Navigate to: `http://localhost:5173/login`
- Use your Super Admin credentials
- Default: `admin@sombango.com` / `admin123` (if using seed data)

### Step 4: Access Campaign Management
- Click on **"Campagnes Pub"** in the admin navigation menu
- Or navigate to: `http://localhost:5173/admin/campaign-approvals`

---

## 🎯 What You'll See

### Main Interface
- **Header**: Shows total campaign count
- **Refresh Button**: Manually reload campaigns
- **Search Bar**: Search by title, shop name, seller name, or description
- **Status Filter**: Dropdown to filter by campaign status
- **Campaign Cards**: All campaigns displayed with full details

### Campaign Card Information
Each card shows:
- ✅ Campaign title and description
- 🏪 Shop name and seller information
- 📅 Campaign dates and duration
- 💰 Budget and payment details
- 🎨 Campaign image preview
- 🏷️ Color-coded status badge
- ⚡ Action buttons (if applicable)

---

## 🔍 Using the Filters

### Search Examples
1. **By Title**: Type "promo" to find all promotion campaigns
2. **By Shop**: Type "Kelard" to find all campaigns from Kelard shop
3. **By Seller**: Type "John" to find campaigns from sellers named John

### Status Filter Options
- **Tous les statuts**: Shows all campaigns (default)
- **En attente**: Only pending campaigns requiring approval
- **Approuvées**: Approved campaigns (may need ad activation)
- **Actives**: Currently running campaigns
- **En pause**: Paused campaigns
- **Terminées**: Completed campaigns
- **Rejetées**: Rejected campaigns (with reasons)
- **Brouillons**: Draft campaigns awaiting payment
- **Expirées**: Expired campaigns

### Combining Filters
You can combine search and status filter:
- Filter: "Actives" + Search: "summer"
- Result: Only active campaigns with "summer" in the title/description

---

## ⚡ Taking Actions

### For Pending Campaigns (🟡 Yellow Badge)
**You'll see two buttons:**

1. **Approuver** (Green)
   - Click to approve the campaign
   - Confirmation modal appears
   - Confirm to approve
   - Seller receives notification

2. **Rejeter** (Red)
   - Click to reject the campaign
   - Modal appears asking for rejection reason
   - Enter reason (required)
   - Seller is refunded automatically
   - Seller receives notification

### For Approved Campaigns with Inactive Ads (🔵 Blue Badge)
**You'll see one button:**

- **Activer les Publicités** (Blue)
  - Click to activate campaign ads
  - Ads become visible on the platform
  - Campaign status changes to "Active"
  - Seller receives notification

### For Other Statuses
**No action required** - Information message shown:
- **Active** 🟢: "Campagne active - Aucune action requise"
- **Completed** ⚫: "Campagne terminée"
- **Rejected** 🔴: "Campagne rejetée"
- **Paused** 🟠: "Campagne en pause"
- **Draft** ⚪: "Brouillon - En attente de paiement par le vendeur"
- **Expired** 🟣: "Campagne expirée"

---

## 📊 Status Color Guide

| Status | Badge Color | Icon | Meaning |
|--------|------------|------|---------|
| En attente | 🟡 Yellow | - | Needs admin approval |
| Approuvée | 🔵 Blue | - | Approved, may need ad activation |
| Active | 🟢 Green | - | Currently running |
| Rejetée | 🔴 Red | - | Rejected by admin |
| Terminée | ⚫ Gray | - | Campaign completed |
| En pause | 🟠 Orange | - | Temporarily paused |
| Brouillon | ⚪ Light Gray | - | Awaiting seller payment |
| Expirée | 🟣 Purple | - | Past end date |

---

## 🎬 Common Workflows

### Workflow 1: Approve a New Campaign
1. Campaign appears with "En attente" (yellow badge)
2. Review campaign details, image, and target URL
3. Click **"Approuver"** button
4. Confirm in the modal
5. Campaign is approved
6. If start date is today → Status becomes "Active"
7. If start date is future → Status becomes "Approved" (needs ad activation later)

### Workflow 2: Reject a Campaign
1. Find campaign with "En attente" status
2. Click **"Rejeter"** button
3. Enter rejection reason (e.g., "Image non conforme")
4. Click **"Confirmer le rejet"**
5. Seller is refunded automatically
6. Seller receives notification with reason

### Workflow 3: Activate Campaign Ads
1. Find campaign with "Approuvée" status and "(Ads inactives)" label
2. Click **"Activer les Publicités"**
3. Ads are activated on the platform
4. Campaign status changes to "Active"
5. Ads start appearing to users

### Workflow 4: Review Completed Campaigns
1. Set filter to "Terminées"
2. Browse through completed campaigns
3. See campaign performance (duration, budget, etc.)
4. Use for reference or analysis

### Workflow 5: Audit Rejected Campaigns
1. Set filter to "Rejetées"
2. Review rejection reasons
3. Identify patterns or common issues
4. Provide feedback to sellers if needed

---

## 🔄 Refresh Campaigns

### Manual Refresh
- Click the **"Actualiser"** button in the header
- Button shows spinning icon while refreshing
- Success toast appears when complete
- Campaigns list is updated

### When to Refresh
- After sellers create new campaigns
- To check for status updates
- After taking actions on campaigns
- Periodically during your admin session

---

## 🐛 Troubleshooting

### Problem: No campaigns showing
**Solutions:**
1. Check if any campaigns exist in database
2. Verify backend is running (`http://localhost:4000`)
3. Check browser console for errors
4. Try clicking "Actualiser" to refresh
5. Clear search/filter if active

### Problem: "Access denied" error
**Solutions:**
1. Verify you're logged in as Super Admin
2. Check your role in the database: `SELECT * FROM users WHERE email = 'your@email.com'`
3. Ensure role_id corresponds to superadmin role
4. Re-login if session expired

### Problem: Search not working
**Solutions:**
1. Check if search query is too specific
2. Try searching with partial words
3. Search is case-insensitive
4. Clear filters and try again

### Problem: Status filter not working
**Solutions:**
1. Ensure campaigns with that status exist
2. Clear search query
3. Try "Tous les statuts" first
4. Refresh the page

### Problem: Action buttons not appearing
**Solutions:**
1. Check campaign status - only certain statuses have actions
2. Pending campaigns → Approve/Reject buttons
3. Approved (inactive ads) → Activate Ads button
4. Other statuses → Info message only
5. Refresh if buttons don't appear

---

## 📱 Mobile View

The interface is responsive:
- Search and filter stack vertically on mobile
- Campaign cards adjust to screen size
- All features available on mobile
- Touch-friendly buttons

---

## ⌨️ Keyboard Shortcuts

### Coming Soon
Future enhancements may include:
- `Ctrl/Cmd + K`: Focus search
- `Ctrl/Cmd + R`: Refresh campaigns
- `Escape`: Clear filters
- `Arrow Keys`: Navigate campaigns

---

## 💡 Tips & Best Practices

### For Efficient Campaign Management

1. **Use Filters Proactively**
   - Start your session by filtering to "En attente"
   - Handle all pending campaigns first
   - Then review other statuses as needed

2. **Search Before Scrolling**
   - If looking for a specific campaign, search first
   - Saves time scrolling through long lists

3. **Rejection Reasons**
   - Be specific in rejection reasons
   - Help sellers understand what to fix
   - Common reasons: "Image non conforme", "Contenu inapproprié", "URL invalide"

4. **Regular Checks**
   - Check pending campaigns multiple times daily
   - Don't let sellers wait too long for approval
   - Set up a routine (e.g., every 2 hours)

5. **Audit Trail**
   - Periodically review rejected campaigns
   - Check for patterns in rejections
   - Provide feedback to sellers if needed

6. **Active Campaign Monitoring**
   - Filter to "Actives" regularly
   - Ensure all active campaigns are appropriate
   - Check for any issues

---

## 📞 Support

### Need Help?
If you encounter issues:

1. Check the troubleshooting section above
2. Review `ADMIN_ALL_CAMPAIGNS_FEATURE.md` for detailed documentation
3. Check server logs: `backend/` terminal
4. Check browser console: F12 → Console tab
5. Contact development team with:
   - Error message screenshot
   - Steps to reproduce
   - Browser and OS info

---

## 🎉 Summary

You now have complete control over all advertising campaigns:
- ✅ View all campaigns regardless of status
- ✅ Filter by any status
- ✅ Search across all campaign data
- ✅ Approve, reject, or activate campaigns
- ✅ Track campaign lifecycle
- ✅ Maintain platform quality

Happy campaign managing! 🚀
