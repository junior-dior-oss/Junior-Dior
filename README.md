# JUNIOR X DEV — Ultimate starter

Plateforme publique avec interface responsive, comptes Supabase, marketplace de projets, soumissions en attente et espace de modération.

## Contenu
- `public/` : site web (HTML/CSS/JS)
- `server.js` : serveur Node.js / Express
- `database.sql` : tables, trigger et règles de sécurité RLS Supabase
- `.env.example` : variables d'environnement locales

## 1. Créer la base de données
1. Crée un projet sur Supabase.
2. Ouvre SQL Editor.
3. Copie-colle le contenu de `database.sql`, puis exécute-le.
4. Dans Project Settings > API, copie Project URL et la clé `anon` / publishable.

## 2. Configurer le site
Dans `public/config.js`, remplace :
- `https://TON-PROJET.supabase.co` par ton Project URL
- `TA_CLE_ANON_PUBLIQUE` par la clé anon/publishable

La clé anon est publique par conception : la sécurité dépend des politiques RLS du fichier SQL. **Ne mets jamais la clé `service_role` dans le navigateur, dans GitHub ou dans `config.js`.**

Dans Supabase > Authentication > URL Configuration, ajoute l'URL de ton site dans Site URL et Redirect URLs. Pour la production, active la confirmation d'e-mail et configure le fournisseur e-mail.

## 3. Tester localement
Prérequis : Node.js 20 ou plus.
```bash
npm install
npm start
```
Ouvre http://localhost:3000

## 4. Déployer sur Render
1. Mets le dossier du projet dans un dépôt GitHub privé.
2. Sur Render, crée un nouveau Web Service et connecte le dépôt.
3. Build Command : `npm install`
4. Start Command : `npm start`
5. Déploie.
6. Ajoute l'URL Render dans Supabase Authentication > URL Configuration.

## 5. Activer l'administration
1. Crée ton compte via le site.
2. Dans Supabase > Authentication > Users, retrouve ton compte et copie son UUID.
3. Dans SQL Editor, exécute :
```sql
update public.profiles
set role = 'admin'
where id = 'COLLE-ICI-TON-UUID';
```
4. Déconnecte-toi puis reconnecte-toi.

## Fonctionnement
- Les visiteurs voient uniquement les projets approuvés.
- Un utilisateur connecté peut soumettre un projet, qui reste `pending`.
- L'utilisateur voit ses propres projets et peut retirer une soumission encore en attente.
- Un administrateur peut approuver ou refuser les soumissions.
- Les permissions sont appliquées côté base de données via RLS.

## Avant une ouverture publique
- Configure la confirmation d'e-mail et une politique de confidentialité.
- Ajoute un mécanisme de signalement, des règles anti-abus et une procédure de suppression de compte.
- Vérifie manuellement les projets et liens soumis.
- Ne permets pas le dépôt ou l'exécution directe de fichiers/scripts arbitraires sans analyse de sécurité.
- Ajoute sauvegardes, surveillance et tests avant de considérer le service prêt pour une utilisation à grande échelle.

Ce dépôt est un socle de départ : l'hébergement et les services Supabase doivent être configurés par le propriétaire du projet avant que les fonctions en ligne deviennent actives.
