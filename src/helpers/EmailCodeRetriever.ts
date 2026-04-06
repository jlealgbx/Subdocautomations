/**
 * EmailCodeRetriever - Fetches access codes from investor emails.
 *
 * Since access codes are delivered via email only, this module connects
 * to a test inbox via IMAP and parses the access code from the email body.
 *
 * SETUP REQUIREMENTS:
 * 1. Create a dedicated test email account (e.g., qa-investor@yourcompany.com)
 * 2. For Gmail: enable "App Passwords" (not regular password)
 * 3. Set IMAP credentials in .env file
 *
 * ALTERNATIVE APPROACHES (if IMAP is too complex):
 * - Use a service like Mailinator or Guerrilla Mail with their API
 * - Use mailtrap.io for a dedicated test email sandbox
 * - If admin UI shows codes: scrape from admin confirmation page instead
 */

interface EmailConfig {
  host: string;
  port: number;
  email: string;
  password: string;
  senderFilter: string;
}

export class EmailCodeRetriever {
  private config: EmailConfig;

  constructor(config?: Partial<EmailConfig>) {
    this.config = {
      host: config?.host || process.env.EMAIL_IMAP_HOST || 'imap.gmail.com',
      port: config?.port || parseInt(process.env.EMAIL_IMAP_PORT || '993'),
      email: config?.email || process.env.EMAIL_ADDRESS || '',
      password: config?.password || process.env.EMAIL_PASSWORD || '',
      senderFilter: config?.senderFilter || process.env.EMAIL_SENDER_FILTER || 'InvestorRelations@gbxgroup.com',
    };
  }

  /**
   * Fetch the most recent access code from the test inbox.
   *
   * Searches for emails from the SmartIQ sender, parses the body
   * for an access code pattern, and returns it.
   *
   * @param maxWaitMs - Maximum time to wait for the email (default: 60s)
   * @param pollIntervalMs - How often to check for new emails (default: 5s)
   */
  async getLatestAccessCode(maxWaitMs = 60000, pollIntervalMs = 5000): Promise<string> {
    // Using imapflow library for IMAP access
    const { ImapFlow } = require('imapflow');

    const client = new ImapFlow({
      host: this.config.host,
      port: this.config.port,
      secure: true,
      auth: {
        user: this.config.email,
        pass: this.config.password,
      },
    });

    try {
      await client.connect();

      const startTime = Date.now();
      let accessCode: string | null = null;

      while (!accessCode && Date.now() - startTime < maxWaitMs) {
        // Open inbox
        const lock = await client.getMailboxLock('INBOX');

        try {
          // Search for recent emails from SmartIQ sender
          const messages = client.fetch(
            {
              from: this.config.senderFilter,
              since: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
            },
            { source: true }
          );

          let latestMessage: string | null = null;
          let latestDate = new Date(0);

          for await (const msg of messages) {
            const source = msg.source.toString();
            // Parse the date and keep the most recent
            const dateMatch = source.match(/Date:\s*(.+)/i);
            if (dateMatch) {
              const msgDate = new Date(dateMatch[1]);
              if (msgDate > latestDate) {
                latestDate = msgDate;
                latestMessage = source;
              }
            }
          }

          if (latestMessage) {
            accessCode = this.parseAccessCode(latestMessage);
          }
        } finally {
          lock.release();
        }

        if (!accessCode) {
          // Wait before polling again
          await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
        }
      }

      await client.logout();

      if (!accessCode) {
        throw new Error(
          `No access code found in emails from ${this.config.senderFilter} within ${maxWaitMs}ms`
        );
      }

      return accessCode;
    } catch (error) {
      await client.logout().catch(() => {});
      throw error;
    }
  }

  /**
   * Parse access code from email body.
   * Adjust the regex pattern based on actual email format from SmartIQ.
   */
  private parseAccessCode(emailBody: string): string | null {
    // Common patterns SmartIQ might use:
    const patterns = [
      /Access\s*Code[:\s]*([A-Z0-9]{6,})/i,         // "Access Code: F9QMN6"
      /code[:\s]*([A-Z0-9]{6,})/i,                    // "code: F9QMN6"
      /Your\s+code\s+is[:\s]*([A-Z0-9]{6,})/i,       // "Your code is F9QMN6"
      /([A-Z0-9]{6})\s*(?:to\s+access|to\s+login)/i,  // "F9QMN6 to access"
    ];

    for (const pattern of patterns) {
      const match = emailBody.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return null;
  }
}

/**
 * Simplified helper: get an access code, falling back to env variable.
 *
 * Usage in tests:
 *   const code = await getAccessCode();
 */
export async function getAccessCode(): Promise<string> {
  // First check if a static code is provided (for manual/local runs)
  if (process.env.ACCESS_CODE) {
    return process.env.ACCESS_CODE;
  }

  // Otherwise, fetch from email
  const retriever = new EmailCodeRetriever();
  return await retriever.getLatestAccessCode();
}
