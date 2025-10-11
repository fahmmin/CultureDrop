got it — here’s a **drop-in Cursor task prompt** updated to use your **existing Walrus blob uploader/viewer** with **public Publisher URL + Aggregator URL**. No Tusky. MongoDB first. Phased v1→v4.

---

# Cursor Task Prompt — Culture Drops (Walrus blobs via existing Publisher/Aggregator + MongoDB)

## Context

Build **Culture Drops**: users upload a place-based post with an **image stored as a Walrus blob** using our existing **blob uploader** (returns `{ blobId, readUrl }` formed from our **Publisher** & **Aggregator** URLs). App data lives in **MongoDB**. Ship in phases:

- **v1**: Create + List drops (uses current blob uploader/viewer).
- **v2**: World map, public reviews, anonymous voting.
- **v3**: “Maximum Walrus”: store extra Walrus metadata; link blobs to Sui (certs/epochs if our uploader provides them).
- **v4**: Walrus Sites publish + NFT that can “evolve” with hype (in-app or on-chain if contract supports).

We already have:

- A working **blob uploader** utility (do not modify) that returns `{ blobId: string, readUrl: string, walrusMeta?: {...} }`.
- Public **Publisher** & **Aggregator** base URLs.

## Global Tech Constraints

- Next.js App Router (TypeScript, Tailwind).
- MongoDB + Mongoose.
- wagmi/viem for wallet connect & message signatures.
- Leaflet + OpenStreetMap for the map (client-only import).
- Keep API responses `{ ok: boolean, data?: any, error?: string }`.

## Environment (.env.local)

```
MONGODB_URI="mongodb://localhost:27017/culture-drops"  # or Atlas URI
SERVER_SALT="replace-with-random-32-bytes"

// Existing Walrus endpoints you already use:
NEXT_PUBLIC_PUBLISHER_BASE_URL="https://<publisher-base>"      # e.g., where blobs are published
NEXT_PUBLIC_AGGREGATOR_BASE_URL="https://<aggregator-base>"    # e.g., read gateway

// Optional chain config for v4 (if you mint):
NEXT_PUBLIC_NFT_CONTRACT=""      # optional
```

---

## Data Models (Mongoose)

Create `lib/mongoose.ts` (connection singleton).

Create `models/CultureDrop.ts`:

```ts
import mongoose, { Schema, models, model } from "mongoose";

const BlobPointer = new Schema(
  {
    blobId: { type: String, required: true },
    url: { type: String, required: true }, // formed from Aggregator or returned by uploader
  },
  { _id: false }
);

const CultureDropSchema = new Schema({
  creatorWallet: { type: String, index: true, required: true },
  title: { type: String, required: true },
  caption: { type: String, required: true },
  city: { type: String, required: true },
  country: { type: String, required: true },

  // GeoJSON for map
  location: {
    type: { type: String, enum: ["Point"], default: "Point" },
    coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
  },

  media: { type: BlobPointer, required: true }, // image blob
  metadata: { type: BlobPointer, required: false }, // optional JSON blob

  hypeScore: { type: Number, default: 0 },
  voteCount: { type: Number, default: 0 },
  uniqueCommenters: { type: Number, default: 0 },

  walrus: {
    // v3: store what our uploader returns (cert, epochs, content hash, etc.)
    certificateId: { type: String },
    contentHash: { type: String },
    epochs: { type: Number },
    publisherUrl: { type: String },
    aggregatorUrl: { type: String },
  },

  nft: {
    // v4: optional
    chain: { type: String },
    contract: { type: String },
    tokenId: { type: String },
    tokenURI: { type: String },
  },

  createdAt: { type: Date, default: () => new Date() },
});

CultureDropSchema.index({ location: "2dsphere" });
export default models.CultureDrop || model("CultureDrop", CultureDropSchema);
```

Create `models/Vote.ts` (v2):

```ts
import { Schema, models, model } from "mongoose";
const VoteSchema = new Schema({
  postId: { type: String, index: true, required: true },
  voteHash: { type: String, unique: true, required: true }, // keccak(wallet|postId|SERVER_SALT)
  createdAt: { type: Date, default: () => new Date() },
});
export default models.Vote || model("Vote", VoteSchema);
```

Create `models/Comment.ts` (v2):

```ts
import { Schema, models, model } from "mongoose";
const CommentSchema = new Schema({
  postId: { type: String, index: true, required: true },
  text: { type: String, required: true },
  pseudo: { type: String, required: true },
  createdAt: { type: Date, default: () => new Date() },
});
export default models.Comment || model("Comment", CommentSchema);
```

---

## Shared Lib

`lib/crypto.ts`:

```ts
import { keccak256, stringToBytes } from "viem";
export function voteHash({
  wallet,
  postId,
  serverSalt,
}: {
  wallet: string;
  postId: string;
  serverSalt: string;
}) {
  return keccak256(
    stringToBytes(`${wallet.toLowerCase()}|${postId}|${serverSalt}`)
  );
}
export function messageFor(action: "create" | "vote", postId?: string) {
  return action === "create" ? "create:culturedrop" : `vote:${postId}`;
}
```

`lib/auth.ts`:

```ts
import { recoverMessageAddress } from "viem";
export function recoverWallet(message: string, signature: `0x${string}`) {
  return recoverMessageAddress({ message, signature });
}
```

`lib/hype.ts`:

```ts
export function timeDecay(createdAt: Date, halfLifeDays = 7) {
  const ageDays = (Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
  return Math.pow(0.5, ageDays / halfLifeDays);
}
export function computeHype({
  upvotes,
  uniqueCommenters,
  createdAt,
}: {
  upvotes: number;
  uniqueCommenters: number;
  createdAt: Date;
}) {
  return (
    1.0 * upvotes +
    0.3 * Math.sqrt(uniqueCommenters) +
    2.0 * timeDecay(createdAt, 7)
  );
}
```

`lib/ratelimit.ts` (basic IP throttling for comments):

```ts
const bucket = new Map<string, number>();
export function limitIp(ip: string, windowMs = 10_000) {
  const now = Date.now();
  const last = bucket.get(ip) ?? 0;
  if (now - last < windowMs) return false;
  bucket.set(ip, now);
  return true;
}
```

---

# V1 — Create & List using existing blob uploader

## API

- **POST `/api/drops`**
  **Body**:

  ```ts
  {
    title: string; caption: string; city: string; country: string;
    lng: number; lat: number;
    media: { blobId: string; url: string };      // from your uploader
    walrus?: { certificateId?: string; contentHash?: string; epochs?: number; publisherUrl?: string; aggregatorUrl?: string; }
    signature: `0x${string}`; wallet: `0x${string}` // message = "create:culturedrop"
  }
  ```

  **Steps**:

  1. Recover wallet from signature; must equal `wallet` in body (lowercased).
  2. Save `CultureDrop` with `location:{ type:'Point', coordinates:[lng,lat] }`.
  3. Persist any provided `walrus` fields exactly as returned by your uploader.
  4. Return created doc.

- **GET `/api/drops?sort=new`**
  Return latest N (e.g., 100) drops; include `media.url` for rendering via **Aggregator URL**.

## UI

- `app/(public)/page.tsx` — **Feed** (grid): image (use `media.url`), title, city/country, createdAt.
- `app/create/page.tsx` — **Create Drop**:

  - Fields + **Upload Image** button that **calls your existing blob uploader**; receive `{ blobId, readUrl, walrusMeta? }`.
  - After upload, POST `/api/drops`.
  - Toasts on success/error.

**V1 Acceptance**

- [ ] Create drop stores MongoDB doc with `blobId` & `url` from existing uploader.
- [ ] Feed lists all drops with images rendering via Aggregator URL.
- [ ] Clean mobile styling.

---

# V2 — World Map + Public Reviews + Anonymous Voting

## API additions

- **GET `/api/drops/map`** → return `_id, title, location, media.url, city, country`.

- **POST `/api/drops/:id/vote`**
  Body: `{ signature, wallet }` where message = `vote:<postId>`
  Steps: recover wallet → compute `voteHash(wallet|postId|SERVER_SALT)` → ensure not in `Vote` → insert → update `voteCount` & `hypeScore` on `CultureDrop`.

- **POST `/api/drops/:id/comment`**
  Body: `{ text, pseudo }`
  Steps: rate-limit via `limitIp(req.ip)` → insert → recompute `uniqueCommenters` & `hypeScore`.

- **GET `/api/rankings`** → top 50 by `hypeScore DESC`.

## UI additions

- `app/map/page.tsx` — **Leaflet map (CSR only)**: plot markers for each drop; popup shows thumbnail + title + link.
- `app/drop/[id]/page.tsx` — **Detail**: big image, caption, location, **Upvote** button (signs `vote:<id>` with wagmi), comments list + form.
- `app/top/page.tsx` — **Leaderboard**.

**V2 Acceptance**

- [ ] Map renders markers for all drops (click → popup → navigate to detail).
- [ ] One-wallet-one-vote enforced via hashed storage; wallet address not stored in votes.
- [ ] Comments saved; hype updates after votes/comments.
- [ ] Leaderboard works.

---

# V3 — “Maximum Walrus” + Sui linking

## Goal

Use everything your **existing uploader** exposes (certificates/epochs/hashes). Persist & expose it.

## Changes

- Extend `walrus` fields in `CultureDrop` as needed (already scaffolded).
- In **Create Drop** client, when uploader returns `walrusMeta`, include it in POST `/api/drops`.
- **GET `/api/drops/:id/walrus`** — return stored Walrus metadata.
- UI: show a **Walrus badge** on Drop Detail with blobId, publisher & aggregator URLs, and certificate id (if present).

**V3 Acceptance**

- [ ] New drops store Walrus metadata from the uploader.
- [ ] `/api/drops/:id/walrus` returns that metadata.
- [ ] Badge visible with blob/cert info.

---

# V4 — Walrus “Sites” + NFT evolution by hype

## Walrus Sites

- `app/sites/page.tsx` — publish a small JSON/HTML **site** using the **same uploader** (treat it as another blob). Save `{ blobId, url }` to `metadata` on a drop or a `sites` collection.

## NFT (optional demo)

- `app/mint/[id]/page.tsx` — build metadata JSON `{ name, description, image: media.url, attributes:[{ trait_type:'Hype', value:hypeScore }] }`, upload via uploader, use resulting `url` as `tokenURI`.
- Mint using a minimal ERC-721 ABI (address from env).
- **Evolution** demo: when `hypeScore` crosses thresholds, allow **“Evolve”** to upload a new metadata JSON (and optionally a derived image hosted as another blob) and either:

  - call `setTokenURI(tokenId, newURI)` if contract supports it, or
  - show evolved artwork **in-app** (on-chain static, acceptable for demo).

**V4 Acceptance**

- [ ] Can publish a small “site” blob and store the pointer.
- [ ] Can mint NFT with `tokenURI` pointing at your Aggregator URL blob.
- [ ] “Evolve” action updates metadata on-chain (if supported) or clearly updates in-app via new blob.

---

## API shapes (exact)

### POST `/api/drops`

```ts
// req.body
{
  title: string, caption: string, city: string, country: string,
  lng: number, lat: number,
  media: { blobId: string, url: string },
  walrus?: { certificateId?: string, contentHash?: string, epochs?: number, publisherUrl?: string, aggregatorUrl?: string },
  signature: `0x${string}`, wallet: `0x${string}`  // message="create:culturedrop"
}
```

### GET `/api/drops?sort=new`

→ `{ ok, data: CultureDrop[] }`

### POST `/api/drops/:id/vote`

```ts
{ signature: `0x${string}`, wallet: `0x${string}` } // message=`vote:${postId}`
```

### POST `/api/drops/:id/comment`

```ts
{ text: string, pseudo: string }
```

### GET `/api/drops/map`

→ minimal marker payload.

### GET `/api/rankings`

→ top by hype.

### GET `/api/drops/:id/walrus`

→ stored Walrus metadata.

---

## UI pages to implement

- Feed `/`
- Create `/create` (uses existing uploader → returns `{ blobId, readUrl, walrusMeta }`)
- Map `/map` (Leaflet)
- Detail `/drop/[id]` (vote/comment + Walrus badge)
- Top `/top`
- Sites `/sites` (publish & show URL)
- (Optional) Mint `/mint/[id]`

---

## Notes for Cursor

- **Do not modify the existing uploader**; treat it as a black box. Expect it to return `{ blobId, readUrl, walrusMeta? }`. Save exactly what it gives you.
- Normalize recovered wallet to lowercase before hashing for votes.
- Votes table stores only `voteHash`, never the raw wallet.
- Leaflet must run client-side (dynamic import, no SSR).
- If types are ambiguous, pick strict, practical TS types and proceed.

**Build v1 now, then v2–v4 behind simple feature flags if needed.**
