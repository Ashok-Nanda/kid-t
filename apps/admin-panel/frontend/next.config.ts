import fs from 'node:fs';
import path from 'node:path';
import type { NextConfig } from 'next';

function readEnvValue(envPath: string, key: string): string | undefined {
  if (!fs.existsSync(envPath)) return undefined;
  const lines = fs
    .readFileSync(envPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.startsWith(`${key}=`));
  const last = lines[lines.length - 1];
  return last ? last.slice(key.length + 1).trim() : undefined;
}

function isConfiguredValue(val?: string): val is string {
  if (!val) return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return (
    !trimmed.startsWith('YOUR_') &&
    !trimmed.startsWith('your-') &&
    !trimmed.startsWith('replace_') &&
    !trimmed.includes('your-web-client-id')
  );
}

function pickConfiguredEnv(keys: string[]): string | undefined {
  const rootEnv = path.resolve(__dirname, '../../../.env');
  const apiEnv = path.resolve(__dirname, '../../../services/api/.env');
  const candidates: Array<string | undefined> = [];

  for (const key of keys) {
    candidates.push(process.env[key]);
    candidates.push(readEnvValue(rootEnv, key));
    candidates.push(readEnvValue(apiEnv, key));
  }
  return candidates.find(isConfiguredValue);
}

const mapsKey = pickConfiguredEnv([
  'NEXT_PUBLIC_GOOGLE_MAPS_API_KEY',
  'GOOGLE_MAPS_API_KEY',
]);

const googleClientId = pickConfiguredEnv([
  'NEXT_PUBLIC_GOOGLE_CLIENT_ID',
  'GOOGLE_OAUTH_CLIENT_ID',
]);

const apiBaseUrl = pickConfiguredEnv(['NEXT_PUBLIC_API_BASE_URL']);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@kid-t/shared'],
  env: {
    ...(mapsKey ? { NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: mapsKey } : {}),
    ...(googleClientId ? { NEXT_PUBLIC_GOOGLE_CLIENT_ID: googleClientId } : {}),
    ...(apiBaseUrl ? { NEXT_PUBLIC_API_BASE_URL: apiBaseUrl } : {}),
  },
};

export default nextConfig;
