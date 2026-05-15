import { Client } from 'ldapts';

interface LdapConfig {
  url: string;
  baseDn: string;
  bindDn: string;
  bindPassword: string;
  userFilter: string;
  tlsRejectUnauthorized: boolean;
  defaultRole: string;
}

export interface LdapUser {
  dn: string;
  email: string;
  name: string;
  samAccountName: string;
}

function getLdapConfig(): LdapConfig | null {
  const url = process.env.LDAP_URL;
  if (!url) return null;

  return {
    url,
    baseDn: process.env.LDAP_BASE_DN || '',
    bindDn: process.env.LDAP_BIND_DN || '',
    bindPassword: process.env.LDAP_BIND_PASSWORD || '',
    userFilter: process.env.LDAP_USER_FILTER || '(sAMAccountName={{username}})',
    tlsRejectUnauthorized: process.env.LDAP_TLS_REJECT_UNAUTHORIZED !== 'false',
    defaultRole: process.env.LDAP_DEFAULT_ROLE || 'user',
  };
}

export function isLdapEnabled(): boolean {
  return !!process.env.LDAP_URL;
}

export function getLdapDefaultRole(): string {
  return process.env.LDAP_DEFAULT_ROLE || 'user';
}

/**
 * Escape LDAP filter special characters to prevent LDAP injection.
 */
function escapeLdapFilter(value: string): string {
  return value.replace(/[\\*()\x00]/g, (char) => {
    const hex = char.charCodeAt(0).toString(16).padStart(2, '0');
    return `\\${hex}`;
  });
}

/**
 * Authenticate a user against Active Directory via LDAP.
 *
 * Strategy:
 *  1. Bind with a service account to search for the user's DN.
 *  2. Re-bind as the found user to verify the password.
 *  3. Return the user's attributes on success, null on failure.
 */
export async function authenticateLdap(
  username: string,
  password: string
): Promise<LdapUser | null> {
  const config = getLdapConfig();
  if (!config) return null;

  if (!password) return null;

  const tlsOptions = config.url.startsWith('ldaps://')
    ? { rejectUnauthorized: config.tlsRejectUnauthorized }
    : undefined;

  // Step 1: Service account bind + user search
  const searchClient = new Client({
    url: config.url,
    tlsOptions,
  });

  try {
    await searchClient.bind(config.bindDn, config.bindPassword);

    const safeUsername = escapeLdapFilter(username);
    const filter = config.userFilter.replace('{{username}}', safeUsername);

    const { searchEntries } = await searchClient.search(config.baseDn, {
      scope: 'sub',
      filter,
      attributes: ['dn', 'mail', 'userPrincipalName', 'sAMAccountName', 'cn', 'displayName'],
    });

    await searchClient.unbind();

    if (searchEntries.length === 0) return null;

    const entry = searchEntries[0];
    const userDn = entry.dn;

    // Step 2: Bind as the user to verify their password
    const userClient = new Client({ url: config.url, tlsOptions });
    try {
      await userClient.bind(userDn, password);
      await userClient.unbind();
    } catch {
      return null;
    }

    const email =
      (entry['mail'] as string) ||
      (entry['userPrincipalName'] as string) ||
      `${username}@ldap`;

    const name =
      (entry['displayName'] as string) ||
      (entry['cn'] as string) ||
      username;

    const samAccountName = (entry['sAMAccountName'] as string) || username;

    return { dn: userDn, email, name, samAccountName };
  } catch {
    await searchClient.unbind().catch(() => {});
    return null;
  }
}
