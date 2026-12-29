import { describe, expect, it } from 'vitest';
import { dnsTxtName, parseDnsTxt, parseDnsTxtRecords, validateDnsTxt } from '../src/index.js';
import { expectRebisError, vectors } from './helpers.js';

// Registro canónico base usado por las pruebas de gramática y validación.
const CANONICAL =
  'v=1;chain=8453;registry=0x1111111111111111111111111111111111111111;project=0x2222222222222222222222222222222222222222222222222222222222222222';

const BASE_RECORD = {
  v: 1,
  chain: 8453,
  registry: '0x1111111111111111111111111111111111111111',
  project: '0x2222222222222222222222222222222222222222222222222222222222222222',
};

describe('dnsTxtName', () => {
  it('builds the exact _webintegrity name from the normalized domain', () => {
    expect(dnsTxtName('tudominio.cl')).toBe('_webintegrity.tudominio.cl');
    expect(dnsTxtName('TuDominio.CL.')).toBe('_webintegrity.tudominio.cl');
    expect(dnsTxtName('MÜNCHEN.de')).toBe('_webintegrity.xn--mnchen-3ya.de');
  });

  it('rejects domains that normalizeDomain rejects, including wildcards', () => {
    expectRebisError(() => dnsTxtName('*.tudominio.cl'), 'INVALID_DOMAIN');
    expectRebisError(() => dnsTxtName('https://tudominio.cl'), 'INVALID_DOMAIN');
    expectRebisError(() => dnsTxtName(''), 'INVALID_DOMAIN');
  });
});

describe('parseDnsTxt', () => {
  // Vectores compartidos con `verify-vectors.mjs`:
  // - `input` puede ser un string o un arreglo de character-strings DNS;
  // - `records` (si existe) se resuelve con `parseDnsTxtRecords`;
  // - `expected` es el objeto canónico o `error` el código exacto esperado.
  for (const vector of vectors.dnsTxt) {
    const label = JSON.stringify(vector.input ?? vector.records);
    const usesRecords = Object.prototype.hasOwnProperty.call(vector, 'records');

    if (vector.error) {
      it(`vector rejects ${label}`, () => {
        if (usesRecords) {
          expectRebisError(
            () =>
              parseDnsTxtRecords(vector.records, {
                cname: vector.cname === true,
              }),
            vector.error,
          );
        } else {
          expectRebisError(() => parseDnsTxt(vector.input), vector.error);
        }
      });
    } else {
      it(`vector parses ${label}`, () => {
        const result = usesRecords
          ? parseDnsTxtRecords(vector.records, { cname: false })
          : parseDnsTxt(vector.input);
        expect(result).toEqual(vector.expected);
      });
    }
  }

  it('returns keys in canonical order so JSON output is deterministic', () => {
    expect(Object.keys(parseDnsTxt(CANONICAL))).toEqual(['v', 'chain', 'registry', 'project']);
  });

  it('normalizes uppercase hex and accepts chain=0', () => {
    const input =
      'PROJECT=0xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA;v=1;chain=0;registry=0xBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB;';
    expect(parseDnsTxt(input)).toEqual({
      v: 1,
      chain: 0,
      registry: '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
      project: '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    });
  });

  it('accepts exactly 512 bytes but rejects 513', () => {
    // 512 bytes exactos: se rellena con espacios exteriores, que son OWS
    // válidos y no forman parte de ningún valor tras el recorte.
    const exact = `${CANONICAL}${' '.repeat(512 - CANONICAL.length)}`;
    expect(exact.length).toBe(512);
    expect(parseDnsTxt(exact)).toEqual(BASE_RECORD);

    const tooLong = `${exact} `;
    expect(tooLong.length).toBe(513);
    expectRebisError(() => parseDnsTxt(tooLong), 'TXT_TOO_LONG');
  });

  it('rejects non-string and malformed array inputs', () => {
    expectRebisError(() => parseDnsTxt(null), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(123), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt({}), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt([]), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt([CANONICAL, 1]), 'TXT_INVALID_FORMAT');
    // Un hueco en el arreglo equivale a un character-string inexistente.
    const sparse = [];
    sparse[1] = CANONICAL;
    expectRebisError(() => parseDnsTxt(sparse), 'TXT_INVALID_FORMAT');
  });

  it('rejects control, whitespace inside values and non-ASCII bytes', () => {
    expectRebisError(() => parseDnsTxt(`${CANONICAL}\n`), 'TXT_NON_ASCII');
    expectRebisError(() => parseDnsTxt(`${CANONICAL}\t`), 'TXT_NON_ASCII');
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'chain=84 53')),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'chain=8453\n')),
      'TXT_NON_ASCII',
    );
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'chain=8453ñ')),
      'TXT_NON_ASCII',
    );
  });

  it('rejects empty records, empty pairs and missing separators', () => {
    expectRebisError(() => parseDnsTxt(''), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt('   '), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(';'), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(`;${CANONICAL}`), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(`${CANONICAL};;`), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(CANONICAL.replace('=', '')), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(`${CANONICAL};chain`), 'TXT_INVALID_FORMAT');
  });

  it('rejects empty keys/values, internal key spaces and literal quotes', () => {
    expectRebisError(() => parseDnsTxt(`=${CANONICAL}`), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(CANONICAL.replace('v=1', 'v=')), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxt(CANONICAL.replace('v=1', 'v =')), 'TXT_INVALID_FORMAT');
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'ch ain=8453')),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(() => parseDnsTxt(CANONICAL.replace('v=1', 'v="1"')), 'TXT_INVALID_FORMAT');
    expectRebisError(
      () =>
        parseDnsTxt(
          CANONICAL.replace(
            'project=0x2222222222222222222222222222222222222222222222222222222222222222',
            "project='0x2222222222222222222222222222222222222222222222222222222222222222'",
          ),
        ),
      'TXT_INVALID_FORMAT',
    );
  });

  it('rejects malformed chain, registry and project values', () => {
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'chain=-1')),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'chain=01')),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'chain=8453.0')),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(
      () => parseDnsTxt(CANONICAL.replace('chain=8453', 'chain=9007199254740992')),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(
      () =>
        parseDnsTxt(
          CANONICAL.replace(
            'registry=0x1111111111111111111111111111111111111111',
            'registry=1111111111111111111111111111111111111111',
          ),
        ),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(
      () =>
        parseDnsTxt(
          CANONICAL.replace(
            'registry=0x1111111111111111111111111111111111111111',
            'registry=0x1111',
          ),
        ),
      'TXT_INVALID_FORMAT',
    );
    expectRebisError(
      () =>
        parseDnsTxt(
          CANONICAL.replace(
            'project=0x2222222222222222222222222222222222222222222222222222222222222222',
            'project=0x2222',
          ),
        ),
      'TXT_INVALID_FORMAT',
    );
  });
});

describe('parseDnsTxtRecords', () => {
  it('accepts multiple identical TXT RRs and returns one canonical object', () => {
    expect(parseDnsTxtRecords([CANONICAL, ` ${CANONICAL} `])).toEqual(BASE_RECORD);
  });

  it('rejects multiple distinct TXT RRs as ambiguous', () => {
    const other = CANONICAL.replace('chain=8453', 'chain=84532');
    expectRebisError(() => parseDnsTxtRecords([CANONICAL, other]), 'TXT_AMBIGUOUS');
  });

  it('rejects CNAME delegation even when TXT data is present', () => {
    expectRebisError(
      () => parseDnsTxtRecords([CANONICAL], { cname: true }),
      'TXT_CNAME_DELEGATION',
    );
  });

  it('reports NO_TXT only when there are no records and no CNAME', () => {
    expectRebisError(() => parseDnsTxtRecords([]), 'NO_TXT');
  });

  it('rejects malformed containers and propagates per-record errors', () => {
    expectRebisError(() => parseDnsTxtRecords(null), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxtRecords(CANONICAL), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxtRecords([CANONICAL, 1]), 'TXT_INVALID_FORMAT');
    expectRebisError(() => parseDnsTxtRecords([CANONICAL, 'v=1;chain=8453']), 'TXT_MISSING_KEY');
  });

  it('accepts a single RR split into multiple character-strings', () => {
    const parts = [CANONICAL.slice(0, 50), CANONICAL.slice(50)];
    expect(parseDnsTxtRecords([parts])).toEqual(BASE_RECORD);
  });

  it('fails closed when a foreign TXT RR shares the name with a valid REBIS RR', () => {
    // Un TXT de verificación de dominio o un SPF en `_webintegrity.<dominio>`
    // no se filtra ni se ignora: invalida el conjunto con el error del parser.
    expectRebisError(
      () => parseDnsTxtRecords([CANONICAL, 'google-site-verification=abc123']),
      'TXT_UNKNOWN_KEY',
    );
    expectRebisError(
      () => parseDnsTxtRecords([CANONICAL, 'v=spf1 include:_spf.example ~all']),
      'TXT_INVALID_FORMAT',
    );
  });
});

describe('parseDnsTxt diagnostic order', () => {
  it('reports an unknown key before a missing key for a typo', () => {
    // `proj` es un typo de `project`: el diagnóstico útil es TXT_UNKNOWN_KEY,
    // no TXT_MISSING_KEY por la clave que el typo dejó ausente.
    const typo =
      'v=1;chain=84532;registry=0x1111111111111111111111111111111111111111;proj=0x2222222222222222222222222222222222222222222222222222222222222222';
    expectRebisError(() => parseDnsTxt(typo), 'TXT_UNKNOWN_KEY');
  });
});

describe('validateDnsTxt', () => {
  it('returns no findings when the record matches the config', () => {
    expect(
      validateDnsTxt(BASE_RECORD, {
        chainId: 8453,
        registry: '0x1111111111111111111111111111111111111111',
        projectId: '0x2222222222222222222222222222222222222222222222222222222222222222',
      }),
    ).toEqual([]);
  });

  it('returns no findings when optional config fields are omitted', () => {
    expect(validateDnsTxt(BASE_RECORD, {})).toEqual([]);
  });

  it('rejects non-canonical records with RebisError instead of TypeError', () => {
    const invalidRecords = [
      null,
      undefined,
      {},
      [],
      'v=1',
      new Date(),
      { ...BASE_RECORD, v: 2 },
      { ...BASE_RECORD, chain: -1 },
      { ...BASE_RECORD, chain: 1.5 },
      { ...BASE_RECORD, registry: `0x${'A'.repeat(40)}` },
      { ...BASE_RECORD, project: `0x${'B'.repeat(64)}` },
      { ...BASE_RECORD, registry: '0x1111' },
      { ...BASE_RECORD, project: '0x2222' },
    ];

    for (const invalid of invalidRecords) {
      expectRebisError(() => validateDnsTxt(invalid), 'TXT_INVALID_FORMAT');
    }
  });

  it('reports chain, registry and project mismatches in spec order', () => {
    const findings = validateDnsTxt(BASE_RECORD, {
      chainId: 84532,
      registry: '0x3333333333333333333333333333333333333333',
      projectId: '0x4444444444444444444444444444444444444444444444444444444444444444',
    });
    expect(findings).toEqual([
      {
        code: 'CHAIN_MISMATCH',
        status: 'FAIL',
        expected: 84532,
        actual: 8453,
      },
      {
        code: 'REGISTRY_MISMATCH',
        status: 'FAIL',
        expected: '0x3333333333333333333333333333333333333333',
        actual: '0x1111111111111111111111111111111111111111',
      },
      {
        code: 'PROJECT_MISMATCH',
        status: 'FAIL',
        expected: '0x4444444444444444444444444444444444444444444444444444444444444444',
        actual: '0x2222222222222222222222222222222222222222222222222222222222222222',
      },
    ]);
  });

  it('compares registry and project hex without distinguishing case', () => {
    const registry = `0x${'abcdef'.repeat(6)}abcd`;
    const project = `0x${'abcdef'.repeat(10)}abcd`;
    const record = { ...BASE_RECORD, registry, project };

    expect(
      validateDnsTxt(record, {
        registry: `0X${'ABCDEF'.repeat(6)}ABCD`,
        projectId: `0X${'ABCDEF'.repeat(10)}ABCD`,
      }),
    ).toEqual([]);
  });

  it('checks the optional PROJECT_ID derivation against adminOriginal', () => {
    // Derivación de `tudominio.cl` + `0x1111...` tomada de test-vectors.json
    // (`projectId`): el dominio se normaliza antes de derivar.
    const derived = '0xaebf775d467162f31da437e9f51aed17f4f924394d23331918dd6637917afd38';
    const record = { ...BASE_RECORD, project: derived };

    expect(
      validateDnsTxt(record, {
        domain: 'TuDominio.CL.',
        adminOriginal: '0x1111111111111111111111111111111111111111',
      }),
    ).toEqual([]);

    const wrong = validateDnsTxt(record, {
      domain: 'tudominio.cl',
      adminOriginal: '0x2222222222222222222222222222222222222222',
    });
    expect(wrong).toEqual([
      {
        code: 'PROJECT_ID',
        status: 'FAIL',
        expected: '0xda73bd5d70514eceb88f97c0865e27c0d28972e9aabfd8597d5da7fe87710abb',
        actual: derived,
      },
    ]);
  });

  it('requires expected.domain when adminOriginal is provided', () => {
    expectRebisError(
      () =>
        validateDnsTxt(BASE_RECORD, {
          adminOriginal: '0x1111111111111111111111111111111111111111',
        }),
      'INVALID_DOMAIN',
    );
  });
});
