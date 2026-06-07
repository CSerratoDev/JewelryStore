import { NextApiRequest, NextApiResponse } from 'next';

// Called from your NestJS admin panel or CI pipeline:
// POST /api/revalidate
// Body: { secret: "...", slug: "diamond-ring" }   ← for a single product
// Body: { secret: "...", slug: "index" }           ← for the catalog

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  // Guard — only your NestJS backend should call this
  if (req.body.secret !== process.env.ISR_REVALIDATE_SECRET) {
    return res.status(401).json({ message: 'Invalid secret' });
  }

  const { slug } = req.body as { slug: string };

  try {
    const path = slug === 'index' ? '/' : `/products/${slug}`;
    await res.revalidate(path);

    return res.json({ revalidated: true, path });
  } catch (err) {
    return res.status(500).json({ message: 'Revalidation failed', error: String(err) });
  }
}