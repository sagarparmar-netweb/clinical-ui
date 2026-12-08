import type { VercelRequest, VercelResponse } from '@vercel/node';

const HF_URL =
  'https://6ad2a15070f3d1e682ea1dbf.endpoints.huggingface.cloud/v1/chat/completions';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const userAuth = req.headers.authorization;
  const authorization = userAuth ?? (process.env['HF_TOKEN'] ? `Bearer ${process.env['HF_TOKEN']}` : undefined);

  if (!authorization) {
    return res.status(401).json({ error: 'No Hugging Face token provided' });
  }

  const upstream = await fetch(HF_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: authorization
    },
    body: JSON.stringify(req.body)
  });

  const text = await upstream.text();
  res.setHeader('Content-Type', upstream.headers.get('content-type') ?? 'application/json');
  return res.status(upstream.status).send(text);
}