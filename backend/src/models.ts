import mongoose, { Schema, type Model } from 'mongoose';

const jsonOpts = {
  virtuals: true,
  versionKey: false,
  transform: (_doc: unknown, ret: Record<string, unknown>) => {
    ret.id = String(ret._id);
    delete ret._id;
    return ret;
  },
};

function makeSchema<T>(definition: Record<string, unknown>, extraOpts: Record<string, unknown> = {}) {
  const schema = new Schema<T>(definition as mongoose.SchemaDefinition<T>, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: jsonOpts,
    toObject: jsonOpts,
    ...extraOpts,
  });
  return schema;
}

/**
 * When an admin deletes something it goes to the bin first: deleted_at is set
 * and the item is hidden everywhere until it is restored or deleted for good.
 * Older items have no deleted_at at all, which counts as not deleted.
 */
const BIN = { deleted_at: { type: Date, default: null } };

/* ——— Users (Admin & Voter accounts) ——— */
const userSchema = makeSchema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'user'], default: 'user' },
});
export const User = (mongoose.models.User as Model<Record<string, unknown>>) || mongoose.model('User', userSchema);

/* ——— Visitor Submissions ——— */
const submissionSchema = makeSchema({
  ...BIN,
  type: { type: String, required: true },
  name: { type: String, required: true },
  contact: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  year: { type: String, default: '' },
  location: { type: String, default: '' },
  credit_name: { type: Boolean, default: true },
  storage_path: { type: String, default: null },
  public_id: { type: String, default: null },
  media_type: { type: String, enum: ['image', 'video', null], default: null },
  language: { type: String, default: 'en' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  admin_note: { type: String, default: null },
});
export const Submission = (mongoose.models.Submission as Model<Record<string, unknown>>) || mongoose.model('Submission', submissionSchema);

/* ——— Content Tables ——— */
const gallerySchema = makeSchema({
  ...BIN,
  storage_path: { type: String, required: true },
  public_id: { type: String, default: null },
  title_en: { type: String, required: true },
  title_ml: { type: String, default: '' },
  caption_en: { type: String, default: '' },
  caption_ml: { type: String, default: '' },
  category: { type: String, required: true },
  era: { type: String, enum: ['old', 'new'], default: 'old' },
  year: { type: String, default: '' },
  credit: { type: String, default: null },
  published: { type: Boolean, default: false },
  submission_id: { type: String, default: null },
});
export const GalleryItem = (mongoose.models.GalleryItem as Model<Record<string, unknown>>) || mongoose.model('GalleryItem', gallerySchema);

const videoSchema = makeSchema({
  ...BIN,
  storage_path: { type: String, required: true },
  public_id: { type: String, default: null },
  poster_path: { type: String, default: null },
  poster_public_id: { type: String, default: null },
  title_en: { type: String, required: true },
  title_ml: { type: String, default: '' },
  caption_en: { type: String, default: '' },
  caption_ml: { type: String, default: '' },
  credit: { type: String, default: null },
  published: { type: Boolean, default: false },
  submission_id: { type: String, default: null },
});
export const VideoItem = (mongoose.models.VideoItem as Model<Record<string, unknown>>) || mongoose.model('VideoItem', videoSchema);

const newsSchema = makeSchema({
  ...BIN,
  date: { type: String, required: true },
  title_en: { type: String, required: true },
  title_ml: { type: String, default: '' },
  tag_en: { type: String, default: '' },
  tag_ml: { type: String, default: '' },
  body_en: { type: String, required: true },
  body_ml: { type: String, default: '' },
  photo_url: { type: String, default: null },
  public_id: { type: String, default: null },
  published: { type: Boolean, default: false },
});
export const NewsPost = (mongoose.models.NewsPost as Model<Record<string, unknown>>) || mongoose.model('NewsPost', newsSchema);

const timelineSchema = makeSchema({
  ...BIN,
  sort_year: { type: Number, required: true },
  when_label: { type: String, required: true },
  title_en: { type: String, required: true },
  title_ml: { type: String, default: '' },
  body_en: { type: String, required: true },
  body_ml: { type: String, default: '' },
  source: { type: String, default: '' },
  photo_url: { type: String, default: null },
  public_id: { type: String, default: null },
  published: { type: Boolean, default: false },
});
export const TimelineEvent = (mongoose.models.TimelineEvent as Model<Record<string, unknown>>) || mongoose.model('TimelineEvent', timelineSchema);

const personSchema = makeSchema({
  ...BIN,
  name: { type: String, required: true },
  role_en: { type: String, default: '' },
  role_ml: { type: String, default: '' },
  story_en: { type: String, default: '' },
  story_ml: { type: String, default: '' },
  photo_url: { type: String, default: null },
  public_id: { type: String, default: null },
  consent_confirmed: { type: Boolean, default: false },
  published: { type: Boolean, default: false },
});
export const Person = (mongoose.models.Person as Model<Record<string, unknown>>) || mongoose.model('Person', personSchema);

export const CONTENT_MODELS: Record<string, Model<Record<string, unknown>>> = {
  gallery_items: GalleryItem,
  video_items: VideoItem,
  news_posts: NewsPost,
  timeline_events: TimelineEvent,
  people: Person,
};

/* ——— Christmas Contest ——— */
const contestEntrySchema = makeSchema({
  ...BIN,
  category: { type: String, enum: ['tree', 'crib'], required: true },
  title: { type: String, required: true },
  description: { type: String, default: null },
  name: { type: String, required: true },
  phone: { type: String, required: true },
  place: { type: String, required: true },
  photo_paths: { type: [String], default: [] },
  photo_public_ids: { type: [String], default: [] },
  video_path: { type: String, default: null },
  video_public_id: { type: String, default: null },
  language: { type: String, default: 'ml' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  score: { type: Number, default: null },
  prize: { type: Number, enum: [1, 2, null], default: null },
  admin_note: { type: String, default: null },
});
export const ContestEntry = (mongoose.models.ContestEntry as Model<Record<string, unknown>>) || mongoose.model('ContestEntry', contestEntrySchema);

const contestVoteSchema = makeSchema({
  voter_id: { type: String, required: true },
  category: { type: String, enum: ['tree', 'crib'], required: true },
  entry_id: { type: String, required: true },
});
contestVoteSchema.index({ voter_id: 1, category: 1 }, { unique: true });
export const ContestVote = (mongoose.models.ContestVote as Model<Record<string, unknown>>) || mongoose.model('ContestVote', contestVoteSchema);

const contestSettingsSchema = makeSchema({
  key: { type: String, default: 'default', unique: true },
  entries_close: { type: String, default: '2026-12-24T23:59:00+05:30' },
  votes_close: { type: String, default: '2026-12-24T23:59:00+05:30' },
  results_published: { type: Boolean, default: false },
  // On: new entries show on the contest page straight away, without waiting for an admin.
  auto_approve: { type: Boolean, default: false },
});
export const ContestSettings = (mongoose.models.ContestSettings as Model<Record<string, unknown>>) || mongoose.model('ContestSettings', contestSettingsSchema);
