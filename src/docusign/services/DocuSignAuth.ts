/**
 * DocuSign Authentication Service
 *
 * Handles JWT Grant authentication flow for server-to-server
 * API calls. This is the recommended approach for backend
 * analytics dashboards (no user login required).
 *
 * Setup requirements:
 * 1. Create an integration key (client ID) in DocuSign Admin
 * 2. Generate an RSA keypair and upload public key to DocuSign
 * 3. Save private key as PEM file
 * 4. Get your API Account ID from DocuSign Admin > API and Keys
 * 5. Grant consent once via browser:
 *    https://account-d.docusign.com/oauth/auth?response_type=code
 *      &scope=signature%20impersonation
 *      &client_id=YOUR_INTEGRATION_KEY
 *      &redirect_uri=http://localhost:3000/callback
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

interface DocuSignAuthConfig {
  integrationKey: string;
  userId: string;        // The impersonated user's GUID
  accountId: string;     // API Account ID
  privateKeyPath: string;
  basePath: string;      // e.g. https://demo.docusign.net/restapi for sandbox
  oauthBasePath: string; // e.g. https://account-d.docusign.com for sandbox
}

export class DocuSignAuth {
  private config: DocuSignAuthConfig;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config?: Partial<DocuSignAuthConfig>) {
    this.config = {
      integrationKey: config?.integrationKey || process.env.DOCUSIGN_INTEGRATION_KEY || '',
      userId: config?.userId || process.env.DOCUSIGN_USER_ID || '',
      accountId: config?.accountId || process.env.DOCUSIGN_ACCOUNT_ID || '',
      privateKeyPath: config?.privateKeyPath || process.env.DOCUSIGN_PRIVATE_KEY_PATH || './docusign-private.pem',
      basePath: config?.basePath || process.env.DOCUSIGN_BASE_PATH || 'https://demo.docusign.net/restapi',
      oauthBasePath: config?.oauthBasePath || process.env.DOCUSIGN_OAUTH_BASE_PATH || 'https://account-d.docusign.com',
    };
  }

  /**
   * Get a valid access token, refreshing if expired.
   */
  async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry - 60000) {
      return this.accessToken;
    }
    await this.requestJWTToken();
    return this.accessToken!;
  }

  getBasePath(): string {
    return this.config.basePath;
  }

  getAccountId(): string {
    return this.config.accountId;
  }

  /**
   * Build a JWT assertion and exchange it for an access token.
   */
  private async requestJWTToken(): Promise<void> {
    const now = Math.floor(Date.now() / 1000);
    const oauthHost = new URL(this.config.oauthBasePath).host;

    // JWT Header
    const header = {
      typ: 'JWT',
      alg: 'RS256',
    };

    // JWT Payload
    const payload = {
      iss: this.config.integrationKey,
      sub: this.config.userId,
      aud: oauthHost,
      iat: now,
      exp: now + 3600,
      scope: 'signature impersonation',
    };

    // Sign the JWT
    const headerB64 = this.base64url(JSON.stringify(header));
    const payloadB64 = this.base64url(JSON.stringify(payload));
    const signingInput = `${headerB64}.${payloadB64}`;

    const privateKey = fs.readFileSync(
      path.resolve(this.config.privateKeyPath),
      'utf-8'
    );

    const sign = crypto.createSign('RSA-SHA256');
    sign.update(signingInput);
    const signature = sign.sign(privateKey);
    const signatureB64 = this.base64url(signature);

    const assertion = `${signingInput}.${signatureB64}`;

    // Exchange JWT for access token
    const tokenUrl = `${this.config.oauthBasePath}/oauth/token`;
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new Error(
        `DocuSign JWT auth failed (${response.status}): ${errorBody}. ` +
        `If consent_required, visit: ${this.config.oauthBasePath}/oauth/auth` +
        `?response_type=code&scope=signature%20impersonation` +
        `&client_id=${this.config.integrationKey}` +
        `&redirect_uri=http://localhost:3000/callback`
      );
    }

    const data: TokenResponse = await response.json();
    this.accessToken = data.access_token;
    this.tokenExpiry = Date.now() + data.expires_in * 1000;
  }

  private base64url(input: string | Buffer): string {
    const buf = typeof input === 'string' ? Buffer.from(input) : input;
    return buf
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }
}
