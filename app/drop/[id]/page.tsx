'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { AnimationBackground } from '@/components/AnimationBackground';
import { VoteButton } from '@/components/VoteButton';
import { CommentSection } from '@/components/CommentSection';
import { WalrusBadge } from '@/components/WalrusBadge';
import { NFTBadge } from '@/components/NFTBadge';
import { useCurrentAccount, useSignAndExecuteTransaction } from '@mysten/dapp-kit';
import { MapPin, Calendar, Loader2, Flame, Sparkles } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import {
    buildMintDropNFTTransaction,
    extractNFTObjectId,
    CULTURE_DROPS_PACKAGE_ID
} from '@/lib/suiContract';

interface Drop {
    _id: string;
    title: string;
    caption: string;
    city: string;
    country: string;
    location?: {
        coordinates: [number, number];
    };
    media: {
        blobId: string;
        url: string;
    };
    voteCount: number;
    uniqueCommenters: number;
    hypeScore: number;
    createdAt: string;
    creatorWallet: string;
    nft?: {
        objectId: string;
        packageId: string;
        mintedAt: string;
        mintedBy: string;
        txDigest: string;
        isMinted: boolean;
    };
}

interface Comment {
    _id: string;
    pseudo: string;
    text: string;
    createdAt: string;
}

export default function DropDetailPage() {
    const params = useParams();
    const dropId = params.id as string;
    const account = useCurrentAccount();
    const { mutateAsync: signAndExecuteTransaction } = useSignAndExecuteTransaction();

    const [drop, setDrop] = useState<Drop | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isMinting, setIsMinting] = useState(false);
    const [showManualInput, setShowManualInput] = useState(false);
    const [manualNftId, setManualNftId] = useState('');

    useEffect(() => {
        const fetchDrop = async () => {
            try {
                const response = await fetch(`/api/drops/${dropId}`);
                const data = await response.json();
                if (data.ok) {
                    setDrop(data.data.drop);
                    setComments(data.data.comments);
                }
            } catch (error) {
                console.error('Failed to fetch drop:', error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchDrop();
    }, [dropId]);

    const handleMintNFT = async () => {
        if (!account) {
            toast.error('Please connect your wallet first');
            return;
        }

        if (!drop) return;

        if (drop.nft?.isMinted) {
            toast.info('This drop is already minted as NFT');
            return;
        }

        setIsMinting(true);
        const toastId = toast.loading('Preparing NFT transaction...');

        try {
            // Build transaction with full drop data
            const tx = buildMintDropNFTTransaction({
                title: drop.title,
                caption: drop.caption,
                city: drop.city,
                country: drop.country,
                blobId: drop.media.blobId,
                imageUrl: drop.media.url,
                dropId: drop._id,
                longitude: drop.location?.coordinates[0] || 0,
                latitude: drop.location?.coordinates[1] || 0,
                hypeScore: drop.hypeScore,
                voteCount: drop.voteCount,
                commentCount: drop.uniqueCommenters,
            });

            toast.loading('Sign transaction in your wallet...', { id: toastId });

            // Sign and execute with options to get full details
            const result = await signAndExecuteTransaction({
                transaction: tx,
            });

            console.log('✅ Transaction successful:', result);

            toast.loading('NFT minted! Extracting object ID...', { id: toastId });

            // Extract NFT object ID (with robust fallbacks)
            const nftObjectId = extractNFTObjectId(result);

            if (!nftObjectId) {
                // Still save the transaction but without object ID
                console.error('⚠️ Could not auto-extract NFT object ID');
                toast.warning(
                    `NFT minted but couldn't auto-detect ID. Check transaction: ${result.digest}`,
                    { id: toastId, duration: 10000 }
                );

                // Save with transaction digest only
                await fetch(`/api/drops/${dropId}/mint`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        nftObjectId: `MANUAL_CHECK_${result.digest}`, // Placeholder
                        packageId: CULTURE_DROPS_PACKAGE_ID,
                        marketplaceId: '', // Not needed for custom contract
                        txDigest: result.digest,
                        wallet: account.address,
                    }),
                });

                toast.info('Please find your NFT in your wallet or check Suiscan', {
                    id: toastId,
                    duration: 10000
                });
                return;
            }

            toast.loading('NFT object ID found! Saving...', { id: toastId });

            // Save to MongoDB
            const saveResponse = await fetch(`/api/drops/${dropId}/mint`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nftObjectId,
                    packageId: CULTURE_DROPS_PACKAGE_ID,
                    marketplaceId: '', // Not needed
                    txDigest: result.digest,
                    wallet: account.address,
                }),
            });

            const saveData = await saveResponse.json();

            if (saveData.ok) {
                toast.success('NFT minted successfully! 🎉', { id: toastId });

                // Update local state
                setDrop({
                    ...drop,
                    nft: saveData.data.nft,
                });
            } else {
                toast.error(saveData.error || 'Failed to save NFT data', { id: toastId });
            }
        } catch (error) {
            console.error('Error minting NFT:', error);
            toast.error(
                error instanceof Error ? error.message : 'Failed to mint NFT',
                { id: toastId }
            );
        } finally {
            setIsMinting(false);
        }
    };

    const handleManualNFTSave = async () => {
        if (!account || !drop || !manualNftId.trim()) return;

        try {
            const response = await fetch(`/api/drops/${dropId}/mint`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    nftObjectId: manualNftId.trim(),
                    packageId: CULTURE_DROPS_PACKAGE_ID,
                    marketplaceId: '',
                    txDigest: 'MANUAL_ENTRY',
                    wallet: account.address,
                }),
            });

            const data = await response.json();

            if (data.ok) {
                toast.success('NFT data saved!');
                setDrop({
                    ...drop,
                    nft: data.data.nft,
                });
                setShowManualInput(false);
                setManualNftId('');
            } else {
                toast.error(data.error || 'Failed to save');
            }
        } catch (error) {
            console.error('Error saving manual NFT ID:', error);
            toast.error('Failed to save NFT ID');
        }
    };

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center w-full min-h-[600px]">
                <AnimationBackground />
                <Loader2 size={48} className="text-[#97F0E5] animate-spin mb-4" />
                <p className="text-[#F7F7F7]/70">Loading drop...</p>
            </div>
        );
    }

    if (!drop) {
        return (
            <div className="flex flex-col items-center justify-center w-full min-h-[600px]">
                <AnimationBackground />
                <p className="text-[#F7F7F7]/70 text-xl">Drop not found</p>
            </div>
        );
    }

    const timeAgo = formatDistanceToNow(new Date(drop.createdAt), { addSuffix: true });

    return (
        <div className="flex flex-col items-center w-full min-h-[600px] font-montreal">
            <AnimationBackground />

            <main className="w-full max-w-6xl px-4 py-8 mt-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column - Image */}
                    <div className="space-y-4">
                        <div className="relative w-full aspect-square rounded-lg overflow-hidden border-2 border-[#97F0E5]">
                            <Image
                                src={drop.media.url}
                                alt={drop.title}
                                fill
                                className="object-cover"
                                priority
                            />
                        </div>

                        {/* Walrus Badge */}
                        <WalrusBadge dropId={dropId} />

                        {/* NFT Badge - Show if minted */}
                        {drop.nft?.isMinted && (
                            <NFTBadge nftData={drop.nft} />
                        )}
                    </div>

                    {/* Right Column - Details */}
                    <div className="space-y-6">
                        {/* Header */}
                        <div>
                            <h1 className="font-mondwest text-3xl md:text-4xl mb-2">
                                {drop.title}
                            </h1>
                            <div className="flex items-center gap-2 text-[#F7F7F7]/70 mb-2">
                                <MapPin size={18} className="text-[#C684F6]" />
                                <span>{drop.city}, {drop.country}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[#F7F7F7]/70 mb-4">
                                <Calendar size={18} className="text-[#97F0E5]" />
                                <span>{timeAgo}</span>
                            </div>
                            <div className="flex items-center gap-2 p-3 bg-[#C684F6]/20 border-2 border-[#C684F6] rounded-md">
                                <Flame size={20} className="text-[#C684F6]" />
                                <span className="font-neuebit text-[#C684F6]">
                                    HYPE SCORE: {drop.hypeScore.toFixed(1)}
                                </span>
                            </div>
                        </div>

                        {/* Caption */}
                        <div>
                            <h3 className="font-neuebit text-lg mb-2">ABOUT THIS PLACE</h3>
                            <p className="text-[#F7F7F7]/80 leading-relaxed">
                                {drop.caption}
                            </p>
                        </div>

                        {/* Vote Button */}
                        <VoteButton
                            dropId={dropId}
                            initialVoteCount={drop.voteCount}
                            onVoteSuccess={(newCount) => {
                                setDrop({ ...drop, voteCount: newCount });
                            }}
                        />

                        {/* Mint as NFT Button */}
                        {!drop.nft?.isMinted && (
                            <div className="space-y-3">
                                <button
                                    onClick={handleMintNFT}
                                    disabled={isMinting || !account}
                                    className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-md font-neuebit transition-all ${isMinting || !account
                                        ? 'bg-[#C684F6]/20 text-[#F7F7F7]/50 cursor-not-allowed'
                                        : 'bg-gradient-to-r from-[#C684F6] to-[#97F0E5] hover:opacity-80 text-[#0C0F1D]'
                                        }`}
                                >
                                    <Sparkles size={20} />
                                    <span>
                                        {isMinting
                                            ? 'MINTING NFT...'
                                            : account
                                                ? 'MINT AS NFT ON SUI'
                                                : 'CONNECT WALLET TO MINT NFT'}
                                    </span>
                                </button>

                                {/* Manual NFT ID Input */}
                                <button
                                    onClick={() => setShowManualInput(!showManualInput)}
                                    className="w-full text-xs text-[#F7F7F7]/50 hover:text-[#97F0E5] transition-colors underline"
                                >
                                    {showManualInput ? 'Hide manual input' : 'Already minted? Enter NFT ID manually'}
                                </button>

                                {showManualInput && (
                                    <div className="p-4 bg-[#0C0F1D] border-2 border-[#97F0E5]/30 rounded-md space-y-2">
                                        <label className="block text-sm font-neuebit text-[#F7F7F7]/70">
                                            NFT Object ID (from Suiscan or wallet)
                                        </label>
                                        <input
                                            type="text"
                                            value={manualNftId}
                                            onChange={(e) => setManualNftId(e.target.value)}
                                            placeholder="0x..."
                                            className="w-full p-2 bg-[#090e1d] border-2 border-[#97F0E5]/30 rounded-md text-[#F7F7F7] font-mono text-sm focus:outline-none focus:border-[#97F0E5]"
                                        />
                                        <button
                                            onClick={handleManualNFTSave}
                                            disabled={!manualNftId.trim()}
                                            className="w-full px-4 py-2 bg-[#97F0E5] hover:bg-[#97F0E5]/80 text-[#0C0F1D] rounded-md font-neuebit transition-all disabled:opacity-50"
                                        >
                                            SAVE NFT ID
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Creator Info */}
                        <div className="p-4 bg-[#0C0F1D] border-2 border-[#97F0E5]/30 rounded-lg">
                            <p className="text-sm font-neuebit text-[#F7F7F7]/70 mb-1">
                                CREATED BY
                            </p>
                            <p className="font-mono text-sm text-[#97F0E5]">
                                {drop.creatorWallet.slice(0, 8)}...{drop.creatorWallet.slice(-6)}
                            </p>
                        </div>

                        {/* Comments Section */}
                        <CommentSection dropId={dropId} initialComments={comments} />
                    </div>
                </div>
            </main>
        </div>
    );
}

