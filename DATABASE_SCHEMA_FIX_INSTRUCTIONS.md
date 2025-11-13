# 🔧 FIX URGENT: Schéma de base de données désynchronisé

## ❌ Problème identifié

La colonne `status` de la table `ad_campaigns` dans MySQL **ne contient pas toutes les valeurs** définies dans le schéma Prisma.

### Valeurs dans Prisma schema (prisma/schema.prisma):
```prisma
enum ad_campaigns_status {
  draft
  pending
  active
  paused
  completed
  expired
  cancelled
  rejected  // ✅ Dans Prisma
  approved  // ❌ MANQUANT dans MySQL!
}
```

### Valeurs réellement dans MySQL:
```sql
enum('draft','pending','active','paused','completed','expired','cancelled','rejected')
```

**Manquant**: `'approved'`

## ✅ Solution

Vous devez ajouter la valeur `'approved'` à l'enum de la colonne `status` dans MySQL.

### Option 1: Migration Prisma (RECOMMANDÉ)

```bash
cd backend
npx prisma migrate dev --name add-approved-status
```

Cette commande va:
1. Comparer le schéma Prisma avec la base de données MySQL
2. Générer une migration SQL pour ajouter 'approved'
3. Appliquer la migration automatiquement

### Option 2: Requête SQL manuelle

Si la migration Prisma ne fonctionne pas, exécutez cette requête SQL directement:

```sql
ALTER TABLE ad_campaigns
MODIFY COLUMN status ENUM(
  'draft',
  'pending',
  'approved',     -- ⬅️ NOUVELLE VALEUR
  'active',
  'paused',
  'completed',
  'expired',
  'cancelled',
  'rejected'
) DEFAULT 'draft';
```

**Comment exécuter**:

1. **Via phpMyAdmin**:
   - Ouvrez phpMyAdmin (http://localhost/phpmyadmin)
   - Sélectionnez la base de données `sombango`
   - Onglet "SQL"
   - Collez la requête ci-dessus
   - Cliquez sur "Exécuter"

2. **Via MySQL CLI**:
   ```bash
   mysql -u root -p sombango
   ```
   Puis collez la requête SQL

3. **Via script Node.js**:
   ```bash
   cd backend
   node fix-enum-status.js
   ```
   (Le script sera créé ci-dessous)

### Option 3: Script Node.js automatique

Créez le fichier `backend/fix-enum-status.js`:

```javascript
const mysql = require('mysql2/promise');

(async () => {
  const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'sombango'
  });

  try {
    console.log('🔧 Ajout de la valeur "approved" à l\'enum status...\n');
    
    await pool.query(`
      ALTER TABLE ad_campaigns
      MODIFY COLUMN status ENUM(
        'draft',
        'pending',
        'approved',
        'active',
        'paused',
        'completed',
        'expired',
        'cancelled',
        'rejected'
      ) DEFAULT 'draft'
    `);
    
    console.log('✅ SUCCESS! L\'enum a été mis à jour.\n');
    
    // Vérifier
    const [cols] = await pool.query('SHOW COLUMNS FROM ad_campaigns LIKE "status"');
    console.log('Nouvelle définition:');
    console.log(cols[0].Type);
    console.log('');
    
    // Mettre à jour la campagne ID 1 avec le statut approved
    await pool.query('UPDATE ad_campaigns SET status = ? WHERE id = 1', ['approved']);
    console.log('✅ Campagne ID 1 mise à jour avec status = approved\n');
    
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  } finally {
    await pool.end();
  }
})();
```

Puis exécutez:
```bash
cd backend
node fix-enum-status.js
```

## 🎯 Après la correction

Une fois l'enum corrigé, exécutez:

```bash
cd backend

# 1. Corriger le statut de la campagne ID 1
node fix-campaign-status.js

# 2. Vérifier que tout fonctionne
node test-campaign-endpoints.js
```

## 📋 Résumé du problème complet

1. **Cause racine**: La base de données MySQL n'a pas été synchronisée avec le schéma Prisma
2. **Impact**: Les campagnes approuvées ne peuvent pas avoir le statut 'approved'
3. **Symptôme**: Les publicités ne s'affichent ni dans l'interface vendeur ni dans le dashboard admin
4. **Solution**: Ajouter 'approved' à l'enum et mettre à jour les campagnes existantes

## ⚠️ IMPORTANT

**Après avoir corrigé l'enum, vous DEVEZ redémarrer le serveur backend** pour que Prisma recharge le schéma:

```bash
# Arrêter le serveur (Ctrl+C)
# Puis redémarrer:
cd backend
npm run dev
```

## ✅ Vérification finale

Pour vérifier que tout fonctionne:

1. Backend démarré: `npm run dev`
2. Ouvrir l'interface vendeur
3. Naviguer vers "Mes Publicités"
4. Les campagnes devraient s'afficher correctement

5. Ouvrir le dashboard admin
6. Naviguer vers "Approbations de Campagnes"
7. Si des campagnes pending existent, elles devraient s'afficher

---

**Date de découverte**: 22 octobre 2025
**Temps de résolution**: ~45 minutes
**Impact**: 🔴 Critique - Système publicitaire non fonctionnel
