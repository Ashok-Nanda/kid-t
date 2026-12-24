import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

function readRootEnvValue(key: string): string | undefined {
  const envPath = path.resolve(__dirname, '../../../.env');
  if (!fs.existsSync(envPath)) return undefined;
  const line = fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .find((l) => l.startsWith(`${key}=`));
  return line ? line.slice(key.length + 1).trim() : undefined;
}

const mapsKey =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ??
  readRootEnvValue('NEXT_PUBLIC_GOOGLE_MAPS_API_KEY') ??
  readRootEnvValue('GOOGLE_MAPS_API_KEY');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@kid-t/shared'],
  env: mapsKey ? { NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey } : {},
};

export default nextConfig;
