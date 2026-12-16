export interface ProjectRecord {
  chainId: string;
  registry: string;
  projectId: string;
}

type ResolverResult =
  { kind: 'found'; record: ProjectRecord } | { kind: 'absent' | 'invalid' | 'unavailable' };

const resolvers = [
  ['Cloudflare', 'https://cloudflare-dns.com/dns-query'],
  ['Google', 'https://dns.google/resolve'],
] as const;

export function normalizeDomain(input: string): string {
  const value = input.trim();
  const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  const domain = url.hostname.replace(/\.$/, '');
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

  if (
    url.username ||
    url.password ||
    !domain.includes('.') ||
    /^[\d.]+$/.test(domain) ||
    domain.length > 239 ||
    !domain.split('.').every((part) => label.test(part))
  ) {
    throw new Error('Escribe un dominio público, por ejemplo, ejemplo.com.');
  }

  return domain;
}

function parseRecord(data: string): ProjectRecord | undefined {
  const strings = data.trim().match(/"(?:[^"\\]|\\.)*"/g);
  if (
    !strings ||
    data
      .trim()
      .replace(/"(?:[^"\\]|\\.)*"/g, '')
      .trim()
  )
    return;

  const value = strings
    .map((part) =>
      part
        .slice(1, -1)
        .replace(/\\(\d{3}|[\\"])/g, (_, escaped: string) =>
          escaped.length === 3 ? String.fromCharCode(Number(escaped)) : escaped,
        ),
    )
    .join('');
  if (value.length > 512 || /[^\x20-\x7e]/.test(value)) return;

  const fields = new Map<string, string>();
  for (const pair of value.trim().replace(/;$/, '').split(';')) {
    const match = /^\s*(v|chain|registry|project)\s*=\s*([^\s"\\;]+)\s*$/i.exec(pair);
    const key = match?.[1]?.toLowerCase();
    const field = match?.[2]?.toLowerCase();
    if (!key || !field || fields.has(key)) return;
    fields.set(key, field);
  }

  const chainId = fields.get('chain') ?? '';
  const registry = fields.get('registry') ?? '';
  const projectId = fields.get('project') ?? '';
  if (
    fields.get('v') !== '1' ||
    !/^(0|[1-9]\d*)$/.test(chainId) ||
    !/^0x[0-9a-f]{40}$/.test(registry) ||
    !/^0x[0-9a-f]{64}$/.test(projectId)
  ) {
    return;
  }
  return { chainId, registry, projectId };
}

async function resolveTxt(endpoint: string, name: string): Promise<ResolverResult> {
  const url = new URL(endpoint);
  url.search = new URLSearchParams({ name, type: 'TXT', cd: '0' }).toString();

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/dns-json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return { kind: 'unavailable' };

    const body = (await response.json()) as {
      Status: number;
      Answer?: { name: string; type: number; data: string }[];
    };
    if (body.Status !== 0 && body.Status !== 3) return { kind: 'unavailable' };

    const answers = (body.Answer ?? []).filter(
      (answer) => answer.name.toLowerCase().replace(/\.$/, '') === name,
    );
    if (answers.some((answer) => answer.type === 5)) return { kind: 'invalid' };
    const txt = answers.filter((answer) => answer.type === 16);
    if (!txt.length) return { kind: 'absent' };

    const records = txt.map((answer) => parseRecord(answer.data));
    const record = records[0];
    if (!record || records.some((entry) => JSON.stringify(entry) !== JSON.stringify(record))) {
      return { kind: 'invalid' };
    }
    return { kind: 'found', record };
  } catch {
    return { kind: 'unavailable' };
  }
}

export interface DnsReport {
  domain: string;
  checkedAt: string;
  status: 'OK' | 'FAIL' | 'ERROR';
  code: string;
  record?: ProjectRecord;
  resolvers: { name: string; result: ResolverResult }[];
}

export async function checkDns(domain: string): Promise<DnsReport> {
  const name = `_webintegrity.${domain}`;
  const [a, b] = await Promise.all([
    resolveTxt(resolvers[0][1], name),
    resolveTxt(resolvers[1][1], name),
  ]);
  const results = [
    { name: resolvers[0][0], result: a },
    { name: resolvers[1][0], result: b },
  ];
  const base = { domain, checkedAt: new Date().toISOString(), resolvers: results };

  if (a.kind === 'unavailable' && b.kind === 'unavailable') {
    return { ...base, status: 'ERROR', code: 'DNS_UNAVAILABLE' };
  }
  if (a.kind !== b.kind) return { ...base, status: 'ERROR', code: 'DNS_INCONSISTENT' };
  if (a.kind === 'absent') return { ...base, status: 'FAIL', code: 'NO_TXT' };
  if (a.kind === 'invalid') return { ...base, status: 'FAIL', code: 'INVALID_TXT' };
  if (
    a.kind === 'found' &&
    b.kind === 'found' &&
    JSON.stringify(a.record) === JSON.stringify(b.record)
  ) {
    return { ...base, status: 'OK', code: 'DNS_MATCH', record: a.record };
  }
  return { ...base, status: 'ERROR', code: 'DNS_INCONSISTENT' };
}
