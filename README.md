# PedroStamp3D

Piattaforma web statica per la gestione di richieste di stampa 3D.

## 🎯 Caratteristiche

- **100% Statico**: Nessun backend server, deploy su GitHub Pages o Netlify
- **Database in-browser**: SQLite via sql.js con persistenza IndexedDB
- **Backup/Restore**: Export e import del database come file `.db`
- **UI Premium Dark**: Design minimal + hero 3D con animazioni fluide
- **Autenticazione Gating**: Login con sessione localStorage (non sicurezza reale)
- **Dashboard Utente**: Gestione richieste e tracking stato
- **Dashboard Admin**: Gestione completa utenti, richieste, colori PLA, piani

## 📦 Stack Tecnologico

- **HTML5/CSS3**: Tailwind CSS (via CDN)
- **JavaScript**: Vanilla JS
- **Database**: SQLite in-browser (sql.js)
- **Persistenza**: IndexedDB
- **Icone**: Lucide Icons
- **Grafici**: Chart.js
- **Font**: Google Fonts (Playfair Display, Inter, JetBrains Mono)

## 🚀 Deploy

### GitHub Pages

1. Crea un repository su GitHub
2. Pusha il codice
3. Vai in Settings > Pages
4. Seleziona il branch `main` e la cartella `/ (root)`
5. Il sito sarà disponibile su `https://username.github.io/PedroStamp3D`

### Netlify

1. Crea un account su Netlify
2. Drag & drop la cartella del progetto su Netlify
3. Il sito sarà immediatamente online

## 📁 Struttura File

```
PedroStamp3D/
├── index.html          # Landing page
├── login.html          # Pagina login
├── dashboard.html      # Dashboard utente
├── admin.html          # Dashboard admin
├── css/
│   ├── main.css        # Design system e layout base
│   ├── components.css  # Componenti UI riusabili
│   └── animations.css # Animazioni motion
├── js/
│   ├── main.js         # Script landing page
│   ├── auth.js         # Autenticazione e sessione
│   ├── db.js           # Gestione database SQLite
│   ├── storage.js      # IndexedDB + export/import
│   └── pages/
│       ├── page-dashboard.js # Controller dashboard utente
│       └── page-admin.js     # Controller dashboard admin
├── assets/
│   ├── icons/          # Icone custom (se necessarie)
│   └── images/         # Immagini (hero 3D, ecc.)
└── data/               # Backup database (opzionale)
```

## 🔑 Setup Iniziale

### Creare Admin Account

Il primo utente admin deve essere creato manualmente nel database:

1. Apri la dashboard admin (`admin.html`)
2. Il sistema richiederà l'inizializzazione del database
3. Usa il seguente account admin pre-configurato:
   - **User ID**: `ADMIN`
   - **Password**: `admin123` (hashato in `db.js`)

⚠️ **Nota di sicurezza**: In produzione, cambia la password admin e usa un sistema di hash più sicuro (es. bcrypt).

### Creare Utenti

Dalla dashboard admin:
1. Vai nella sezione "Utenti"
2. Clicca "Aggiungi Utente"
3. Compila nome, user ID, password e piano
4. L'utente potrà accedere con le credenziali fornite

## 🎨 Design System

### Palette Colori

- **Background**: `#0a0a0a` (primary), `#111111` (secondary), `#1a1a1a` (tertiary)
- **Border**: `#222222` (subtle), `#333333` (medium)
- **Text**: `#ffffff` (primary), `#a0a0a0` (secondary), `#666666` (tertiary)
- **Accent**: `#00d4aa` (primary verde menta), `#00a8ff` (secondary ciano)
- **Status**: `#22c55e` (success), `#f59e0b` (warning), `#ef4444` (error)

### Tipografia

- **Display**: Playfair Display (titoli)
- **Body**: Inter (testo)
- **Code**: JetBrains Mono (codice)

### Spaziature

- **Section spacing**: 120px (hero), 100px (standard), 80px (alt)
- **Mobile**: 40% riduzione spaziature

## 🔄 Backup e Restore

### Export Database

Dalla dashboard admin:
1. Vai in "Impostazioni"
2. Clicca "Esporta DB"
3. Il file `.db` verrà scaricato

### Import Database

Dalla dashboard admin:
1. Vai in "Impostazioni"
2. Clicca "Importa DB"
3. Seleziona il file `.db` da importare
4. ⚠️ Questo sovrascriverà il database corrente

## 📊 Database Schema

### Tabelle

- **users**: Utenti del sistema
- **plans**: Piani disponibili (Starter, Basic, Pro, Advanced, Enterprise)
- **requests**: Richieste di stampa
- **colors**: Colori PLA disponibili
- **request_history**: Storico cambiamenti stato richieste

## 🎯 Piani Disponibili

| Piano | Crediti | Richieste/mese | Priorità | Supporto |
|-------|---------|----------------|----------|----------|
| Starter | 10 | 5 | 1 | Email |
| Basic | 25 | 10 | 2 | Email |
| Pro | 50 | 20 | 3 | Chat |
| Advanced | 100 | 50 | 4 | Chat |
| Enterprise | 250 | Illimitate | 5 | Priority |

## ⚠️ Limiti e Note Importanti

### Sicurezza

- **Non è un sistema di autenticazione reale**: Il login è solo un "gating" UX
- **Password hashate semplicemente**: Usando `btoa()` (base64) - non sicuro per produzione
- **Nessun backend**: Tutto è client-side, quindi vulnerabile a manipolazioni

### STL Files

- **Solo metadata**: I file STL non vengono caricati nel sistema
- **Canale esterno**: Gli utenti devono condividere i file via Discord/WhatsApp
- **Nome file**: Il sistema salva solo il nome del file per riferimento

### Multi-Device Sync

- **Nessun sync automatico**: Il database è locale al browser
- **Backup manuale**: Usa export/import per spostare dati tra dispositivi

## 🎨 Hero 3D

Per creare l'immagine hero 3D:

1. Usa **Pixelmator Pro** (Mac) o **Canva** (cross-platform)
2. Cerca "3D printer" o "3D print" nelle risorse stock
3. Applica un filtro scuro per integrare con il tema dark
4. Esporta come **WebP** (< 200KB) o **PNG** (se serve trasparenza)
5. Dimensioni: 1200x800px desktop, 600x400px mobile
6. Sostituisci il placeholder in `index.html`

## 📱 Responsive

Il sito è completamente responsive:
- **Desktop**: Layout a 3 colonne per pricing, sidebar fissa per admin
- **Tablet**: Layout a 2 colonne, sidebar collassabile
- **Mobile**: Layout a 1 colonna, menu hamburger

## ♿ Accessibilità

- **prefers-reduced-motion**: Animazioni disabilitate per chi preferisce
- **Keyboard navigation**: Tutti gli elementi interattivi navigabili da tastiera
- **Contrast ratios**: Ratio minimo 4.5:1 per testo normale

## 🚀 Performance

- **GPU-accelerated animations**: Transizioni hardware-accelerated
- **Lazy loading**: Immagini caricate solo quando visibili
- **Debounced save**: Salvataggio IndexedDB con debounce 500ms
- **Minified assets**: CDN per librerie esterne

## 📝 Licenza

Progetto creato per PedroStamp3D.

## 👤 Autore

Pedro - 2026
