export const googleCallbackPath = '/api/auth/callback/google';

export class AuthConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthConfigurationError';
  }
}

export function googleCallbackUrl(appUrl: string) {
  return new URL(googleCallbackPath, appUrl).toString();
}

export function getAuthConfiguration() {
  const values = {
    googleClientId: process.env.GOOGLE_CLIENT_ID?.trim(),
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim(),
    authSecret: process.env.AUTH_SECRET?.trim(),
    appUrl: process.env.NEXT_PUBLIC_APP_URL?.trim(),
  };
  const environmentNames = {
    googleClientId: 'GOOGLE_CLIENT_ID',
    googleClientSecret: 'GOOGLE_CLIENT_SECRET',
    authSecret: 'AUTH_SECRET',
    appUrl: 'NEXT_PUBLIC_APP_URL',
  } as const;

  const missing = (Object.keys(values) as Array<keyof typeof values>)
    .filter((key) => !values[key])
    .map((key) => environmentNames[key]);
  if (missing.length > 0) {
    throw new AuthConfigurationError(`Authentication is not configured: ${missing.join(', ')}`);
  }

  try {
    new URL(values.appUrl!);
  } catch {
    throw new AuthConfigurationError('NEXT_PUBLIC_APP_URL must be a valid URL');
  }

  return {
    googleClientId: values.googleClientId!,
    googleClientSecret: values.googleClientSecret!,
    authSecret: values.authSecret!,
    appUrl: values.appUrl!,
  };
}
