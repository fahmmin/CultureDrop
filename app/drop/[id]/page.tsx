'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import { AnimationBackground } from '@/components/AnimationBackground';
import { VoteButton } from '@/components/VoteButton';
import { CommentSection } from '@/components/CommentSection';
import { WalrusBadge } from '@/components/WalrusBadge';
import { MapPin, Calendar, Loader2, Flame } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Drop {
    _id: string;
    title: string;
    caption: string;
    city: string;
    country: string;
    media: {
        blobId: string;
        url: string;
    };
    voteCount: number;
    uniqueCommenters: number;
    hypeScore: number;
    createdAt: string;
    creatorWallet: string;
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

    const [drop, setDrop] = useState<Drop | null>(null);
    const [comments, setComments] = useState<Comment[]>([]);
    const [isLoading, setIsLoading] = useState(true);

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

