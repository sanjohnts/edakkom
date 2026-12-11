import { Router } from 'express';
import { v2 as cloudinary } from 'cloudinary';
import { requireAdmin } from '../middleware/auth.js';

export const mediaRouter = Router();

function configureCloudinary() {
  const cloud_name = process.env.CLOUDINARY_CLOUD_NAME;
  const api_key = process.env.CLOUDINARY_API_KEY;
  const api_secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud_name || !api_key || !api_secret) {
    throw new Error('Cloudinary environment variables are not configured');
  }
  cloudinary.config({ cloud_name, api_key, api_secret });
  return { cloud_name, api_key, api_secret };
}

/**
 * Generates a short-lived Cloudinary upload signature so the browser can upload
 * images or videos directly to Cloudinary without hitting serverless body limits.
 */
mediaRouter.post('/sign', (req, res) => {
  try {
    const { cloud_name, api_key, api_secret } = configureCloudinary();
    const rawFolder = String(req.body?.folder ?? 'edakkom/submissions').replace(/[^a-zA-Z0-9/_-]/g, '');
    const folder = rawFolder || 'edakkom/submissions';
    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = { folder, timestamp };
    const signature = cloudinary.utils.api_sign_request(paramsToSign, api_secret);
    res.json({ timestamp, signature, cloudName: cloud_name, apiKey: api_key, folder });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Could not sign upload' });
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
    res.status(500).json({ error: err instanceof Error ? err.message : 'Delete failed' });
  }
});
