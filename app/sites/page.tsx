'use client';

import { useState, useEffect } from 'react';
import { useCurrentAccount, useSignPersonalMessage } from '@mysten/dapp-kit';
import { AnimationBackground } from '@/components/AnimationBackground';
import { Globe, FileCode, Send, ExternalLink, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { messageFor } from '@/lib/crypto';
import { uploadToWalrus } from '@/lib/uploadBlob';
import { formatDistanceToNow } from 'date-fns';

interface Site {
    _id: string;
    title: string;
    description: string;
    contentBlob: {
        blobId: string;
        url: string;
    };
    creatorWallet: string;
    createdAt: string;
}

export default function SitesPage() {
    const account = useCurrentAccount();
    const { mutateAsync: signMessage } = useSignPersonalMessage();

    const [sites, setSites] = useState<Site[]>([]);
    const [isLoadingSites, setIsLoadingSites] = useState(true);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [content, setContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const publisherUrl = process.env.NEXT_PUBLIC_PUBLISHER_BASE_URL || 'https://publisher.walrus-testnet.walrus.space';
    const aggregatorUrl = process.env.NEXT_PUBLIC_AGGREGATOR_BASE_URL || 'https://aggregator.walrus-testnet.walrus.space';

    useEffect(() => {
        fetchSites();
    }, []);

    const fetchSites = async () => {
        try {
            const response = await fetch('/api/sites');
            const data = await response.json();
            if (data.ok) {
                setSites(data.data);
            }
        } catch (error) {
            console.error('Failed to fetch sites:', error);
        } finally {
            setIsLoadingSites(false);
        }
    };

    const handlePublish = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!account) {
            toast.error('Please connect your wallet first');
            return;
        }

        if (!title.trim() || !content.trim()) {
            toast.error('Please provide title and content');
            return;
        }

        setIsSubmitting(true);
        const toastId = toast.loading('Uploading to Walrus...');

        try {
            // Create a blob from the content
            const contentBlob = new Blob([content], { type: 'text/html' });
            const file = new File([contentBlob], `${title.replace(/\s+/g, '-')}.html`, {
                type: 'text/html',
            });

            // Upload to Walrus
            const uploadResult = await uploadToWalrus(file, publisherUrl, aggregatorUrl);

            toast.loading('Signing transaction...', { id: toastId });

            // Sign message
            const message = messageFor('create');
            const messageBytes = new TextEncoder().encode(message);
            const { signature } = await signMessage({ message: messageBytes });

            toast.loading('Publishing site...', { id: toastId });

            // Submit to API
            const response = await fetch('/api/sites', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: title.trim(),
                    description: description.trim(),
                    contentBlob: {
                        blobId: uploadResult.blobId,
                        url: uploadResult.url,
                    },
                    walrus: uploadResult.walrusMeta,
                    signature,
                    wallet: account.address,
                }),
            });

            const data = await response.json();

            if (data.ok) {
                toast.success('Site published successfully! 🎉', { id: toastId });
                setSites([data.data, ...sites]);
                setTitle('');
                setDescription('');
                setContent('');
            } else {
                toast.error(data.error || 'Failed to publish site', { id: toastId });
            }
        } catch (error) {
            console.error('Error publishing site:', error);
            toast.error(
                error instanceof Error ? error.message : 'Failed to publish site',
                { id: toastId }
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="flex flex-col items-center w-full min-h-[600px] font-montreal">
            <AnimationBackground />

            <main className="w-full max-w-7xl px-4 py-8 mt-8">
                <div className="mb-8 text-center">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <Globe size={48} className="text-[#97F0E5]" />
                        <h1 className="font-mondwest text-4xl md:text-6xl">
                            Walrus Sites
                        </h1>
                    </div>
                    <p className="text-[#F7F7F7]/70 max-w-2xl mx-auto">
                        Publish HTML/JSON content as Walrus blobs. Your content is stored permanently on Walrus blockchain, secured by Sui signatures, and accessible forever.
                    </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Publish Form */}
                    <div className="bg-[#0C0F1D] border-2 border-[#97F0E5]/30 rounded-lg p-6">
                        <h2 className="font-mondwest text-2xl mb-4 flex items-center gap-2">
                            <FileCode size={24} className="text-[#97F0E5]" />
                            Publish to Walrus
                        </h2>

                        <form onSubmit={handlePublish} className="space-y-4">
                            <div>
                                <label className="block text-sm font-neuebit text-[#F7F7F7]/70 mb-2">
                                    Title *
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="My Walrus Site"
                                    className="w-full p-3 bg-[#090e1d] border-2 border-[#97F0E5]/30 rounded-md text-[#F7F7F7] focus:outline-none focus:border-[#97F0E5] transition-colors"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-neuebit text-[#F7F7F7]/70 mb-2">
                                    Description
                                </label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Optional description"
                                    className="w-full p-3 bg-[#090e1d] border-2 border-[#97F0E5]/30 rounded-md text-[#F7F7F7] focus:outline-none focus:border-[#97F0E5] transition-colors"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-neuebit text-[#F7F7F7]/70 mb-2">
                                    HTML/JSON Content * (Permanent Walrus Storage)
                                </label>
                                <textarea
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    rows={12}
                                    placeholder='<html><body><h1>Hello Walrus!</h1></body></html>'
                                    className="w-full p-3 bg-[#090e1d] border-2 border-[#97F0E5]/30 rounded-md text-[#F7F7F7] font-mono text-sm focus:outline-none focus:border-[#97F0E5] transition-colors resize-none"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting || !account}
                                className={`w-full flex items-center justify-center gap-2 px-6 py-3 rounded-md font-neuebit transition-all ${isSubmitting || !account
                                    ? 'bg-[#97F0E5]/20 text-[#F7F7F7]/50 cursor-not-allowed'
                                    : 'bg-[#97F0E5] hover:bg-[#97F0E5]/80 text-[#0C0F1D]'
                                    }`}
                            >
                                <Send size={18} />
                                <span>
                                    {isSubmitting
                                        ? 'PUBLISHING...'
                                        : account
                                            ? 'PUBLISH SITE'
                                            : 'CONNECT WALLET FIRST'}
                                </span>
                            </button>
                        </form>
                    </div>

                    {/* Published Sites */}
                    <div>
                        <h2 className="font-mondwest text-2xl mb-4">Published Sites</h2>

                        {isLoadingSites ? (
                            <div className="flex flex-col items-center justify-center py-20">
                                <Loader2 size={40} className="text-[#97F0E5] animate-spin mb-4" />
                                <p className="text-[#F7F7F7]/70">Loading sites...</p>
                            </div>
                        ) : sites.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-20 bg-[#0C0F1D] border-2 border-[#97F0E5]/30 rounded-lg">
                                <Globe size={48} className="text-[#F7F7F7]/30 mb-4" />
                                <p className="text-[#F7F7F7]/50">No sites published to Walrus yet</p>
                            </div>
                        ) : (
                            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                                {sites.map((site) => (
                                    <div
                                        key={site._id}
                                        className="p-4 bg-[#0C0F1D] border-2 border-[#97F0E5]/30 rounded-lg hover:border-[#97F0E5] transition-colors"
                                    >
                                        <div className="flex items-start justify-between mb-2">
                                            <h3 className="font-neuebit text-lg text-[#97F0E5]">
                                                {site.title}
                                            </h3>
                                            <a
                                                href={site.contentBlob.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="p-2 hover:bg-[#97F0E5]/20 rounded-md transition-colors"
                                            >
                                                <ExternalLink size={18} className="text-[#97F0E5]" />
                                            </a>
                                        </div>

                                        {site.description && (
                                            <p className="text-sm text-[#F7F7F7]/70 mb-2">
                                                {site.description}
                                            </p>
                                        )}

                                        <div className="flex items-center justify-between text-xs text-[#F7F7F7]/50">
                                            <span>
                                                {formatDistanceToNow(new Date(site.createdAt), {
                                                    addSuffix: true,
                                                })}
                                            </span>
                                            <span className="font-mono">
                                                {site.creatorWallet.slice(0, 6)}...
                                                {site.creatorWallet.slice(-4)}
                                            </span>
                                        </div>

                                        <div className="mt-2 p-2 bg-[#090e1d] rounded text-xs font-mono text-[#F7F7F7]/50 truncate">
                                            Blob: {site.contentBlob.blobId}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}

