/** Domains that must not be used for registration (RFC reserved, obvious fakes, local). */
const BLOCKED_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "test.org",
  "test.net",
  "invalid",
  "localhost",
  "local",
  "domain.com",
  "email.com",
  "mailinator.com",
  "tempmail.com",
  "throwaway.email",
  "fakeinbox.com",
  "yopmail.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "sharklasers.com",
  "grr.la",
  "guerrillamailblock.com",
  "pokemail.net",
  "spam4.me",
  "10minutemail.com",
  "10minutemail.net",
  "10minmail.com",
  "20minutemail.com",
  "temp-mail.org",
  "tempmail.net",
  "tempmailo.com",
  "tmpmail.net",
  "tmpmail.org",
  "dispostable.com",
  "maildrop.cc",
  "mailnesia.com",
  "getnada.com",
  "trashmail.com",
  "trashmail.net",
  "trashmail.me",
  "mailcatch.com",
  "mintemail.com",
  "mytemp.email",
  "emailondeck.com",
  "fake-mail.net",
  "fakemailgenerator.com",
  "burnermail.io",
  "discard.email",
  "discardmail.com",
  "discardmail.de",
  "mailinator.net",
  "mailinator.org",
  "mailinator2.com",
  "sogetthis.com",
  "spamgourmet.com",
  "mailnull.com",
  "spambox.us",
  "tempr.email",
  "throwawaymail.com",
  "mail-temp.com",
  "moakt.com",
  "inboxkitten.com",
  "getairmail.com",
  "crazymailing.com",
  "mailforspam.com",
  "mailhazard.com",
  "mailhazard.us",
  "mailhz.me",
  "mailscrap.com",
  "mailtemp.net",
  "meltmail.com",
  "mohmal.com",
  "nospamfor.us",
  "nowmymail.com",
  "objectmail.com",
  "proxymail.eu",
  "rcpt.at",
  "rhyta.com",
  "rmqkr.net",
  "spamfree24.org",
  "spamherelots.com",
  "spamhereplease.com",
  "spamspot.com",
  "spaml.com",
  "spaml.de",
  "superrito.com",
  "suremail.info",
  "tafmail.com",
  "teleworm.us",
  "tempinbox.com",
  "tempmailaddress.com",
  "tempmailer.com",
  "tempmailer.de",
  "tempomail.fr",
  "temporaryemail.net",
  "temporarymailaddress.com",
  "thanksnospam.info",
  "thisisnotmyrealemail.com",
  "tmail.ws",
  "trbvm.com",
  "trillianpro.com",
  "tyldd.com",
  "uggsrock.com",
  "veryrealemail.com",
  "viditag.com",
  "vpn.st",
  "wegwerfadresse.de",
  "wegwerfemail.de",
  "wegwerfmail.de",
  "wegwerfmail.net",
  "wegwerfmail.org",
  "wh4f.org",
  "whyspam.me",
  "willselfdestruct.com",
  "winemaven.info",
  "wronghead.com",
  "wuzup.net",
  "wuzupmail.net",
  "xoxy.net",
  "yapped.net",
  "yep.it",
  "yogamaven.com",
  "zoemail.org",
  "zoemail.net",
]);

export const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function extractEmailDomain(email: string): string | null {
  const at = email.lastIndexOf("@");
  if (at < 1 || at === email.length - 1) return null;
  return email.slice(at + 1).toLowerCase();
}

export type EmailValidationResult =
  | { ok: true }
  | { ok: false; error: string; code: "invalid_format" | "blocked_domain" };

export function validateRegistrationEmail(email: string): EmailValidationResult {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !EMAIL_FORMAT_RE.test(normalized)) {
    return { ok: false, error: "Invalid email address", code: "invalid_format" };
  }

  const domain = extractEmailDomain(normalized);
  if (!domain) {
    return { ok: false, error: "Invalid email address", code: "invalid_format" };
  }

  if (BLOCKED_DOMAINS.has(domain)) {
    return {
      ok: false,
      error: "Please use a real email address from a trusted provider",
      code: "blocked_domain",
    };
  }

  return { ok: true };
}

export function isEmailVerified(
  emailVerified: Date | null | undefined,
): boolean {
  return emailVerified instanceof Date;
}
