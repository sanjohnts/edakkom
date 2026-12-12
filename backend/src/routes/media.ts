import { Router } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { requireAdmin, verifyToken, type AuthRequest } from '../middleware/auth.js';
import { rateLimit, sendError } from '../guard.js';

export const mediaRouter = Router();

export function configureCloudinary() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret) {
    throw new Error('Cloudinary environment variables are not configured');
  }
  cloudinary.config({ cloud_name, api_key, api_secret });
  return { cloud_name, api_key, api_secret };
}

/** Folders anyone may upload to (the contest and the "share a memory" form). */
const PUBLIC_FOLDERS = new Set(['edakkom/submissions', 'edakkom/contest']);
/** File types public uploads may be: photos and short videos. Signed, so Cloudinary enforces it. */
const PUBLIC_FORMATS = 'jpg,jpeg,png,webp,heic,heif,mp4,mov,m4v';

/**
 * Generates a short-lived Cloudinary upload signature so the browser can upload
 * images or videos directly to Cloudinary without hitting serverless body limits.
 *
 * Visitors may only sign uploads into the public folders, only for photo and
 * video formats, and only 30 times in 10 minutes. Any other folder (the admin
 * app uses edakkom/admin) needs an admin login.
 */
mediaRouter.post('/sign', rateLimit('sign', 30, 10 * 60_000), (req: AuthRequest, res) => {
  try {
    const { cloud_name, api_key, api_secret } = configureCloudinary();
    const folder = String(req.body?.folder ?? 'edakkom/submissions').replace(/[^a-zA-Z0-9/_-]/g, '') || 'edakkom/submissions';
    const isPublic = PUBLIC_FOLDERS.has(folder);
    if (!isPublic && verifyToken(req)?.role !== 'admin') {
      res.status(403).json({ error: 'Uploads to this folder need an admin login.' });
      return;
    }
    const timestamp = Math.round(Date.now() / 1000);
    const params: Record<string, string | number> = { folder, timestamp };
    if (isPublic) params.allowed_formats = PUBLIC_FORMATS;
    const signature = cloudinary.utils.api_sign_request(params, api_secret);
    // `params` must all be sent with the upload, exactly as signed.
    res.json({ timestamp, signature, cloudName: cloud_name, apiKey: api_key, folder, params });
  } catch (err) {
    sendError(res, err, 'Could not prepare the upload');
  }
});

mediaRouter.post('/delete', requireAdmin, async (req, res) => {
  try {
    configureCloudinary();
    const publicId = String(req.body?.publicId ?? '').trim();
    const resourceType = req.body?.resourceType === 'video' ? 'video' : 'image';
    if (!publicId) {
      res.status(400).json({ error: 'publicId is required' });
      return;
    }
    const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    res.json({ result });
  } catch (err) {
    sendError(res, err, 'Delete failed');
  }
});
