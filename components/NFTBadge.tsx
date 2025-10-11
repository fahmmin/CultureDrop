'use client';

import { ExternalLink, Sparkles } from 'lucide-react';
import { getSuiExplorerUrl } from '@/lib/suiContract';

interface NFTBadgeProps {
    nftData: {
        objectId: string;
        mintedAt: string | Date;
        mintedBy: string;
        txDigest: string;
    };
}

export function NFTBadge({ nftData }: NFTBadgeProps) {
    const { objectId, mintedBy, txDigest } = nftData;

    return (
        <div className="p-6 bg-gradient-to-br from-[#C684F6]/20 to-[#97F0E5]/20 border-2 border-[#C684F6] rounded-lg space-y-4">
            <div className="flex items-center gap-3 mb-4">
                <Sparkles size={28} className="text-[#C684F6]" />
                <h3 className="font-mondwest text-2xl text-[#F7F7F7]">
                    Minted as NFT
                </h3>
            </div>

            <div className="space-y-3">
                {/* NFT Object ID */}
                <div className="p-3 bg-[#0C0F1D] rounded-md">
                    <p className="text-sm font-neuebit text-[#F7F7F7]/70 mb-1">
                        NFT OBJECT ID
                    </p>
                    <div className="flex items-center justify-between">
                        <p className="font-mono text-sm text-[#C684F6]">
                            {objectId.slice(0, 8)}...{objectId.slice(-6)}
                        </p>
                        <a
                            href={getSuiExplorerUrl(objectId, 'object')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 hover:bg-[#C684F6]/20 rounded-md transition-colors"
                        >
                            <ExternalLink size={16} className="text-[#C684F6]" />
                        </a>
                    </div>
                </div>

                {/* Transaction */}
                <div className="p-3 bg-[#0C0F1D] rounded-md">
                    <p className="text-sm font-neuebit text-[#F7F7F7]/70 mb-1">
                        MINT TRANSACTION
                    </p>
                    <div className="flex items-center justify-between">
                        <p className="font-mono text-sm text-[#97F0E5]">
                            {txDigest.slice(0, 8)}...{txDigest.slice(-6)}
                        </p>
                        <a
                            href={getSuiExplorerUrl(txDigest, 'txn')}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 hover:bg-[#97F0E5]/20 rounded-md transition-colors"
                        >
                            <ExternalLink size={16} className="text-[#97F0E5]" />
                        </a>
                    </div>
                </div>

                {/* Minted By */}
                <div className="p-3 bg-[#0C0F1D] rounded-md">
                    <p className="text-sm font-neuebit text-[#F7F7F7]/70 mb-1">
                        MINTED BY
                    </p>
                    <p className="font-mono text-sm text-[#F7F7F7]">
                        {mintedBy.slice(0, 12)}...{mintedBy.slice(-8)}
                    </p>
                </div>

                {/* Info */}
                <div className="p-3 bg-[#C684F6]/10 rounded-md">
                    <p className="text-xs text-[#F7F7F7]/70 leading-relaxed">
                        ✨ This drop is now a permanent NFT on the Sui blockchain!
                        You can view it in your Sui wallet, transfer it, or trade it.
                    </p>
                </div>
            </div>
        </div>
    );
}

