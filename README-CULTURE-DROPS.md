# Culture Drops - Place-Based Social Platform

A decentralized social platform where users share and discover amazing places around the world. All images are stored permanently on **Walrus**, and all interactions are secured with **Sui wallet signatures**.

## 🚀 Features

### ✅ Phase 1 - Core Features (COMPLETED)

- **Create Drops**: Share places with images stored on Walrus
- **Feed**: Browse all drops with sorting (newest/top hype)
- **Wallet Authentication**: Sui wallet integration for secure creation

### ✅ Phase 2 - Social Features (COMPLETED)

- **World Map**: Interactive Leaflet map showing all drops globally
- **Voting System**: Anonymous upvoting (one vote per wallet per drop)
- **Comments & Reviews**: Public commenting with pseudonyms
- **Leaderboard**: Top 50 drops ranked by hype score
- **Drop Detail Pages**: Full view with image, caption, votes, and comments

### ✅ Phase 3 - Maximum Walrus (COMPLETED)

- **Walrus Metadata Display**: Shows blob ID, certificate ID, epochs, Sui object ID
- **Walrus Badge**: Detailed metadata view on each drop
- **Aggregator & Publisher URLs**: Full transparency of Walrus storage

### ✅ Phase 4 - Walrus Sites (COMPLETED)

- **Sites Publisher**: Upload HTML/JSON content as Walrus blobs
- **Sites Gallery**: Browse all published sites
- **Permanent Hosting**: Content stored forever on Walrus

## 🏗️ Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes
- **Database**: MongoDB + Mongoose
- **Storage**: Walrus (via Publisher & Aggregator)
- **Blockchain**: Sui (wallet signatures & authentication)
- **Maps**: Leaflet + OpenStreetMap
- **UI**: Custom fonts (Mondwest, Montreal, Neuebit), Lucide icons, Sonner toasts

## 📦 Setup

### Prerequisites

- Node.js 20+
- MongoDB (local or Atlas)
- Sui wallet (for testing)

### Installation

```bash
# Install dependencies
yarn install

# Configure environment
# Update .env.local with your settings:
MONGODB_URI="mongodb://localhost:27017/culture-drops"
SERVER_SALT="your-random-32-byte-salt"
NEXT_PUBLIC_PUBLISHER_BASE_URL="https://publisher.walrus-testnet.walrus.space"
NEXT_PUBLIC_AGGREGATOR_BASE_URL="https://aggregator.walrus-testnet.walrus.space"
NEXT_PUBLIC_SUI_NETWORK="testnet"

# Run development server
yarn dev
```

Visit `http://localhost:3000` and connect your Sui wallet!

## 🎯 Usage

### Creating a Drop

1. Click "Create" in the navigation
2. Connect your Sui wallet
3. Upload an image (max 10 MiB)
4. Fill in title, caption, city, country, and coordinates
5. Sign the transaction
6. Your image is uploaded to Walrus and drop is created!

### Interacting with Drops

- **View Feed**: Browse all drops on the home page
- **View Map**: See drops plotted on a world map
- **Upvote**: Click the upvote button (requires wallet connection)
- **Comment**: Leave a review with any pseudonym
- **View Walrus Details**: See full Walrus metadata on each drop

### Publishing Sites

1. Go to "Sites" page
2. Connect your Sui wallet
3. Enter HTML or JSON content
4. Publish to Walrus
5. Your content is accessible via the returned Walrus URL

## 🧪 Testing

Run basic utility tests:

```bash
# Install jest (if not already)
yarn add -D jest @types/jest ts-jest

# Run tests
yarn test
```

## 📊 Data Models

### CultureDrop

- `title`, `caption`, `city`, `country`
- `location` (GeoJSON Point for mapping)
- `media` (Walrus blob pointer)
- `voteCount`, `uniqueCommenters`, `hypeScore`
- `walrus` (full Walrus metadata)
- `creatorWallet` (Sui address)

### Vote

- `postId`, `voteHash` (anonymous)
- Uses `keccak256(wallet|postId|SERVER_SALT)` for privacy

### Comment

- `postId`, `text`, `pseudo`
- Public reviews with chosen display names

### Site

- `title`, `description`
- `contentBlob` (Walrus blob pointer)
- `walrus` (metadata)
- `creatorWallet`

## 🔐 Security

- **Signature Verification**: All creation/voting actions require valid Sui wallet signatures
- **Anonymous Voting**: Vote hashing ensures privacy while preventing double-voting
- **Rate Limiting**: IP-based throttling on comments
- **No Personal Data**: Wallet addresses are the only identifier

## 🎨 Design

The app features a cyberpunk-inspired design with:

- **Colors**:
  - Primary: `#97F0E5` (cyan/mint)
  - Secondary: `#C684F6` (purple)
  - Background: `#0C0F1D` (dark blue)
- **Fonts**:
  - Mondwest (display)
  - Montreal (body)
  - Neuebit (accents)
- **Fully responsive** for mobile, tablet, and desktop

## 🚀 Deployment

Deploy to Vercel, Netlify, or any Next.js-compatible host:

```bash
# Build for production
yarn build

# Start production server
yarn start
```

Make sure to set all environment variables in your hosting platform!

## 📝 API Reference

- `POST /api/drops` - Create a new drop
- `GET /api/drops?sort=new|hype` - List drops
- `GET /api/drops/:id` - Get single drop with comments
- `GET /api/drops/map` - Get map markers
- `POST /api/drops/:id/vote` - Upvote a drop
- `POST /api/drops/:id/comment` - Add a comment
- `GET /api/drops/:id/walrus` - Get Walrus metadata
- `GET /api/rankings` - Get top 50 by hype
- `POST /api/sites` - Publish a Walrus site
- `GET /api/sites` - List published sites

## 🙏 Credits

Built with ❤️ using:

- [Walrus](https://docs.wal.app/) - Decentralized storage
- [Sui](https://sui.io/) - Blockchain & wallet authentication
- [Next.js](https://nextjs.org/) - React framework
- [Leaflet](https://leafletjs.com/) - Interactive maps

---

**Enjoy sharing amazing places with the world! 🌍✨**
