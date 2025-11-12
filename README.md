# 🧪 Blockchain Simulator - Demo 58

Une simulation interactive de réseau blockchain avec architecture modulaire moderne.

## 📋 Description

Démo de simulation d'un réseau blockchain avec visualisation en temps réel des transactions, gestion des nœuds, animations visuelles et statistiques détaillées. Le projet a été entièrement refactorisé d'un fichier HTML monolithique vers une architecture modulaire professionnelle.

## ✨ Fonctionnalités

### 🌐 Simulation réseau
- **Nœuds multiples** : Malik, Laura, Anaïs, Kevin + relais XX, YY, ZZ
- **Routage intelligent** avec relais aléatoires
- **Cycles de connectivité** (Kevin : 3 rounds ON, 3 rounds OFF)
- **Participants dynamiques** (ajout/suppression jusqu'à 20 utilisateurs)

### 🎨 Interface visuelle
- **Animations fluides** : halos colorés, clignotements, effets de transition
- **Statistiques en temps réel** : hauteur blockchain, index ST, messages en transit
- **Logs multi-niveaux** : central (persistant) et éphémère (4s de rétention)
- **Contrôles intuitifs** : pause/reprendre, vitesse variable, participants

### ⚙️ Moteur L1
- **Gestion des tickets** blockchain avec création/finalisation
- **Purge automatique** des logs anciens
- **Système d'événements** robuste
- **État global** synchronisé

## 🚀 Démarrage rapide

### Installation
```bash
npm install
```

### Développement
```bash
npm run dev
# Ouvre http://localhost:3000
```

### Accès aux versions
- **Version modulaire optimisée** : [http://localhost:3000/index-optimized.html](http://localhost:3000/index-optimized.html)
- **Version originale (legacy)** : [http://localhost:3000/demo58.html](http://localhost:3000/demo58.html)

### Build de production
```bash
npm run build
npm run preview
```

## 📁 Architecture du projet

```
src/
├── styles/                 # 🎨 CSS modulaire
│   ├── variables.css      # Variables globales
│   ├── layout.css         # Structure générale
│   ├── components.css     # Composants UI
│   ├── animations.css     # Effets visuels
│   └── main.css          # Point d'entrée
├── core/                  # 🧠 Logique métier
│   ├── state-manager.js   # Gestion d'état centralisée
│   ├── network-manager.js # Simulation réseau
│   └── l1-engine.js      # Moteur blockchain L1
├── ui/                   # 🖼️ Interface utilisateur
│   ├── ui-controller.js   # Orchestration UI
│   ├── vital-stats.js     # Statistiques temps réel
│   └── logs.js           # Gestion des journaux
├── utils/                # 🛠️ Utilitaires
│   ├── time-utils.js      # Gestion temporelle
│   ├── dom-utils.js       # Manipulation DOM
│   └── animation-utils.js # Animations modulaires
└── app.js                # 🚀 Point d'entrée principal
```

## 🎮 Utilisation

### Contrôles de base
- **Pause/Reprendre** : Bouton ⏸/▶ ou touche `Espace`
- **Vitesse** : Sélecteur (x4 rapide → x4 lent)
- **Participants** : Ajoutez 0-20 utilisateurs supplémentaires

### Raccourcis clavier
- `Espace` : Pause/reprendre
- `1-5` : Préréglages de vitesse rapide
- `Ctrl+R` : Reset de la simulation

### Debugging
```javascript
// Dans la console du navigateur
window.debugApp()          // État complet de l'application
window.app.exportData()    // Export JSON des données
window.L1.getStats()       // Statistiques du moteur L1
```

## 🔧 Fonctionnalités avancées

### Export des données
- **Logs** : Export TXT, CSV ou JSON via `window.app.ui.logs.exportLogs()`
- **État** : Sauvegarde complète via `window.app.exportData()`
- **Statistiques** : Métriques réseau via `window.app.ui.vitalStats.exportStats()`

### Notifications système
- Notifications de démarrage
- Alertes d'erreurs
- Confirmations d'actions importantes

### Personnalisation
Modifiez les couleurs et dimensions dans `src/styles/variables.css` :
```css
:root {
  --accent: #10B981;        /* Couleur principale */
  --bg-dark: #0a0a0a;      /* Fond */
  --txt-main: #e5e7eb;     /* Texte */
}
```

## 📊 Migration de l'ancien code

| **Avant (monolithique)** | **Après (modulaire)** |
|---------------------------|------------------------|
| 1 fichier HTML de 1400+ lignes | 15+ modules organisés |
| CSS, HTML, JS mélangés | Séparation des responsabilités |
| Fonctions globales éparpillées | Classes avec méthodes organisées |
| Difficile à maintenir | Architecture extensible |
| Pas de gestion d'erreurs | Try/catch appropriés |

## 🛠️ Scripts disponibles

```bash
npm run dev              # Serveur de développement
npm run dev:legacy       # Version originale
npm run build           # Build de production
npm run preview         # Preview du build
npm run lint            # Vérification ESLint
npm run lint:fix        # Correction automatique
npm run clean           # Nettoyage du dossier dist
```

## 📈 Performances

- **Démarrage** : <2s pour initialisation complète
- **Animations** : 60 FPS avec CSS hardware-accelerated
- **Mémoire** : Gestion optimisée des logs (max 100 entrées)
- **Build** : Bundle optimisé avec tree-shaking

## 🤝 Contribution

Pour ajouter une fonctionnalité :

1. **Nouveau nœud** : Modifier `StateManager` → `nodeRegistry`
2. **Nouvelle animation** : Ajouter dans `animations.css` + `AnimationUtils`
3. **Nouvelle statistique** : État dans `StateManager` + affichage dans `VitalStats`

## 📝 Documentation

- **README-OPTIMIZED.md** : Documentation technique complète
- **Commentaires inline** : JSDoc dans tous les modules
- **Architecture** : Diagrammes dans `/docs` (à venir)

## 🐛 Debugging

### Erreurs communes
- **Module non trouvé** : Vérifiez les chemins d'import
- **Animation saccadée** : Pause automatique si onglet masqué
- **Logs manquants** : Période de calme après purge (600ms)

### Logs utiles
```javascript
console.log(window.app.state.exportState())  // État complet
console.log(window.L1.getLogBuffer())        // Buffer L1
```

## 📄 Licence

MIT - Libre d'utilisation et de modification

---

**Version** : 1.0.0-modular  
**Auteur** : Malik  
**Dernière mise à jour** : 11 novembre 2025

🎉 **Prêt à explorer votre simulation blockchain modulaire !**
