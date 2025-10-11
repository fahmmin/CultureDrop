import mongoose, { Schema, models, model, Document } from 'mongoose';

const SiteSchema = new Schema({
    title: { type: String, required: true },
    description: { type: String },
    creatorWallet: { type: String, index: true, required: true },

    // The content blob (HTML/JSON)
    contentBlob: {
        blobId: { type: String, required: true },
        url: { type: String, required: true },
    },

    // Optional metadata
    walrus: {
        certificateId: { type: String },
        suiObjectId: { type: String },
        endEpoch: { type: Number },
    },

    createdAt: { type: Date, default: () => new Date() },
});

SiteSchema.index({ createdAt: -1 });

export interface ISite extends Document {
    title: string;
    description?: string;
    creatorWallet: string;
    contentBlob: {
        blobId: string;
        url: string;
    };
    walrus?: {
        certificateId?: string;
        suiObjectId?: string;
        endEpoch?: number;
    };
    createdAt: Date;
}

export default (models.Site as mongoose.Model<ISite>) ||
    model<ISite>('Site', SiteSchema);

