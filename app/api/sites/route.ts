import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongoose';
import Site from '@/models/Site';
import { verifySuiSignature, normalizeSuiAddress } from '@/lib/auth';
import { messageFor } from '@/lib/crypto';

// POST /api/sites - Publish a new Walrus site
export async function POST(request: NextRequest) {
    try {
        await connectDB();

        const body = await request.json();
        const { title, description, contentBlob, walrus, signature, wallet } = body;

        if (!title || !contentBlob || !signature || !wallet) {
            return NextResponse.json(
                { ok: false, error: 'Missing required fields' },
                { status: 400 }
            );
        }

        // Verify signature (reuse create message for simplicity)
        const message = messageFor('create');
        const isValid = await verifySuiSignature({
            message,
            signature,
            address: wallet,
        });

        if (!isValid) {
            return NextResponse.json(
                { ok: false, error: 'Invalid signature' },
                { status: 401 }
            );
        }

        const normalizedWallet = normalizeSuiAddress(wallet);

        // Create site
        const site = await Site.create({
            title,
            description: description || '',
            creatorWallet: normalizedWallet,
            contentBlob: {
                blobId: contentBlob.blobId,
                url: contentBlob.url,
            },
            walrus: walrus || {},
        });

        return NextResponse.json({
            ok: true,
            data: site,
        });
    } catch (error) {
        console.error('Error creating site:', error);
        return NextResponse.json(
            { ok: false, error: 'Failed to create site' },
            { status: 500 }
        );
    }
}

// GET /api/sites - List all published sites
export async function GET(request: NextRequest) {
    try {
        await connectDB();

        const { searchParams } = new URL(request.url);
        const limit = parseInt(searchParams.get('limit') || '50');

        const sites = await Site.find()
            .sort({ createdAt: -1 })
            .limit(limit)
            .lean();

        return NextResponse.json({
            ok: true,
            data: sites,
        });
    } catch (error) {
        console.error('Error fetching sites:', error);
        return NextResponse.json(
            { ok: false, error: 'Failed to fetch sites' },
            { status: 500 }
        );
    }
}

