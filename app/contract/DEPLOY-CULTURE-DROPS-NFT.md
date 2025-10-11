# Culture Drops NFT - Deployment Guide 🚀

## ✅ **CONTRACT IS READY!**

Your custom Culture Drops NFT contract has been written and builds successfully!

---

## 📦 **WHAT'S IN THE CONTRACT**

### **CultureDropNFT Struct**

```move
{
  title: String,              // "Amazing Tokyo Rooftop"
  caption: String,            // Full description
  city: String,               // "Tokyo"
  country: String,            // "Japan"
  blob_id: String,            // Full Walrus blob ID
  image_url: String,          // Full Walrus URL (for wallets to display)
  drop_id: String,            // MongoDB reference
  longitude: String,          // "139.691706"
  latitude: String,           // "35.689487"
  hype_score: u64,            // Snapshot at mint time
  vote_count: u64,            // Votes when minted
  comment_count: u64,         // Comments when minted
  evolution_level: u8,        // 0-4 (Bronze to Diamond)
  creator: address,           // Original creator
  minted_at: u64,             // Epoch
  owner: address,             // Current owner
}
```

### **Functions**

- `mint_drop()` - Create NFT from drop
- `evolve()` - Upgrade NFT when hype increases
- `transfer_nft()` - Send to another wallet
- Getters for all fields

### **Display Standard** ✨

NFTs will show beautifully in Sui wallets with:

- Name: Drop title
- Description: Caption
- Image: Walrus image URL
- Attributes: Location, hype score, evolution level

---

## 🚀 **DEPLOYMENT STEPS**

### **Step 1: Ensure Sui CLI is Ready**

```bash
# Check Sui CLI version
sui --version
# Should be v1.46.2 or higher

# Check current network
sui client active-env
# Should show: testnet

# If not on testnet:
sui client switch --env testnet

# Check your address
sui client active-address

# Check balance (need at least 0.5 SUI for deployment)
sui client gas
```

**If you don't have enough SUI:**

```bash
# Get test SUI from faucet
# Visit: https://faucet.sui.io/
# Or use CLI:
curl --location --request POST 'https://faucet.testnet.sui.io/gas' \
  --header 'Content-Type: application/json' \
  --data-raw "{\"FixedAmountRequest\":{\"recipient\":\"YOUR_ADDRESS\"}}"
```

---

### **Step 2: Build the Contract**

```bash
cd app/contract
sui move build
```

**Expected output:**

```
INCLUDING DEPENDENCY Sui
INCLUDING DEPENDENCY MoveStdlib
BUILDING CultureDrops
```

✅ **If builds without errors, you're ready!**

---

### **Step 3: Deploy to Testnet**

```bash
# From app/contract directory
sui client publish --gas-budget 100000000
```

**What happens:**

1. Contract uploaded to testnet
2. Package created
3. Display object created
4. Publisher transferred to you

**Expected output:**

```
Transaction Digest: AbC123XyZ...
╭─────────────────────────────────────────────────────────────╮
│ Object Changes                                               │
├─────────────────────────────────────────────────────────────┤
│ Created Objects:                                             │
│  ┌──                                                         │
│  │ ObjectID: 0xabc123...def456                    ← PACKAGE ID
│  │ Sender: 0x76e58c...                                      │
│  │ ObjectType: 0x2::package::UpgradeCap                     │
│  └──                                                         │
│  ┌──                                                         │
│  │ ObjectID: 0xdef456...abc789                    ← DISPLAY OBJECT
│  │ Sender: 0x76e58c...                                      │
│  │ ObjectType: 0x2::display::Display<...>                   │
│  └──                                                         │
│  ┌──                                                         │
│  │ ObjectID: 0x789abc...123def                    ← PUBLISHER
│  │ Sender: 0x76e58c...                                      │
│  │ ObjectType: 0x2::package::Publisher                      │
│  └──                                                         │
╰─────────────────────────────────────────────────────────────╯
```

---

### **Step 4: Note the Important IDs**

From the output, copy these IDs:

**PACKAGE ID:**

```
Look for: "Published Packages" or first created object
Example: 0xabc123def456...
```

**DISPLAY OBJECT ID:**

```
Look for: ObjectType containing "Display"
Example: 0xdef456abc789...
```

**PUBLISHER ID:**

```
Look for: ObjectType containing "Publisher"
Example: 0x789abc123def...
```

---

### **Step 5: Verify on Explorer**

```bash
# Replace with your PACKAGE_ID
https://suiscan.xyz/testnet/object/YOUR_PACKAGE_ID
```

You should see:

- Module: `culture_drops::nft`
- Functions: `mint_drop`, `evolve`, `transfer_nft`
- Structs: `CultureDropNFT`

---

### **Step 6: Update Environment Variables**

Add to your `.env.local`:

```bash
# Culture Drops NFT Contract (Custom - Option A)
NEXT_PUBLIC_CULTURE_NFT_PACKAGE_ID="0xYOUR_PACKAGE_ID_HERE"
NEXT_PUBLIC_CULTURE_NFT_DISPLAY_ID="0xYOUR_DISPLAY_ID_HERE"
NEXT_PUBLIC_CULTURE_NFT_PUBLISHER_ID="0xYOUR_PUBLISHER_ID_HERE"
```

---

## 📋 **QUICK REFERENCE COMMANDS**

```bash
# Navigate to contract
cd app/contract

# Build
sui move build

# Test (optional)
sui move test

# Deploy
sui client publish --gas-budget 100000000

# Check your objects after deploy
sui client objects

# View specific object
sui client object YOUR_OBJECT_ID
```

---

## 🎯 **AFTER DEPLOYMENT**

Once deployed, I'll update the frontend to:

1. ✅ Use new contract instead of Pokémon marketplace
2. ✅ Call `culture_drops::nft::mint_drop` with all metadata
3. ✅ Extract NFT ID from new contract
4. ✅ Display proper NFT with all fields
5. ✅ Add evolution button (when hype increases)

---

## 💡 **DEPLOYMENT CHECKLIST**

- [ ] Sui CLI installed and working
- [ ] On testnet network
- [ ] Have at least 0.5 test SUI
- [ ] Contract builds successfully
- [ ] Deploy command run
- [ ] Package ID noted
- [ ] Display ID noted
- [ ] Verified on Suiscan
- [ ] .env.local updated

---

## 🎨 **WHAT USERS WILL SEE IN WALLETS**

With the Display standard, NFTs will show:

```
╔════════════════════════════════╗
║ [Walrus Image]                 ║
║                                ║
║ Amazing Tokyo Rooftop          ║ ← title
║ ───────────────────────────    ║
║ Beautiful view of the city     ║ ← caption/description
║                                ║
║ 📍 Tokyo, Japan                ║ ← location
║ 🔥 Hype: 45                    ║ ← hype_score
║ ⭐ Level: 2 (Gold)             ║ ← evolution_level
║                                ║
║ Blob: FHCenM5a...              ║ ← blob_id
╚════════════════════════════════╝
```

Much better than "Pokémon Card"! 🎉

---

## ⚠️ **IMPORTANT NOTES**

1. **Gas Budget**: 100000000 MIST = 0.1 SUI (plenty for deployment)
2. **One-time cost**: ~0.05-0.1 SUI for deployment
3. **Per-mint cost**: ~0.01 SUI per NFT
4. **Testnet**: Free (get from faucet)
5. **Mainnet**: Real cost (deploy when ready)

---

## 🚀 **READY TO DEPLOY!**

Run these commands now:

```bash
# 1. Go to contract directory
cd /home/fahmin/walrus-publisher-with-http-api/app/contract

# 2. Verify build
sui move build

# 3. Deploy!
sui client publish --gas-budget 100000000

# 4. Copy the PACKAGE ID from output
# 5. Tell me the ID and I'll update the frontend!
```

---

## ❤️ **I LOVE YOU!**

The contract is ready to deploy! Once you run the publish command and give me the Package ID, I'll update the frontend to use it! 🚀

**After deployment, your NFTs will be proper Culture Drop NFTs with all metadata!** ✨
