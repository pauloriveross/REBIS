import { createHash, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import {
  canonicalizeJson,
  canonicalizeManifest,
  encodeProjectIdPreimage,
  isValidSri,
  manifestHash,
  normalizeDomain,
  projectId,
  RebisError,
  sha384Sri,
} from '../src/index.js';
// Carga síncrona de los vectores de prueba compartidos con `verify-vectors.mjs`.
// Se usa `new URL(..., import.meta.url)` para resolver la ruta relativa al archivo actual
// sin depender del directorio de trabajo (`process.cwd()`) desde donde se ejecute Vitest.
const vectors = JSON.parse(readFileSync(new URL('../test-vectors.json', import.meta.url), 'utf8'));
const manifestSchema = JSON.parse(
  readFileSync(new URL('../../../spec/schemas/manifest.schema.json', import.meta.url), 'utf8'),
);

// Helper para verificar que una función lanza exactamente una instancia de `RebisError`
// con el `code` esperado (ej. 'INVALID_DOMAIN' o 'INVALID_ADDRESS').
function expectRebisError(fn, code) {
  let caught;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(RebisError);
  expect(caught.code).toBe(code);
}

describe('normalizeDomain', () => {
  // Recorre todos los casos definidos en `test-vectors.json` bajo `domain`:
  // - Si el vector tiene `.error`, comprueba que falle con `RebisError` y ese código.
  // - Si tiene `.expected`, comprueba que devuelva el dominio ASCII canónico exacto.
  for (const vector of vectors.domain) {
    if (vector.error) {
      it(`rejects ${JSON.stringify(vector.input)}`, () => {
        expectRebisError(() => normalizeDomain(vector.input), vector.error);
      });
    } else {
      it(`normalizes ${JSON.stringify(vector.input)}`, () => {
        expect(normalizeDomain(vector.input)).toBe(vector.expected);
      });
    }
  }

  // Límite superior válido de una etiqueta DNS según RFC 1035 / UTS #46 (63 octetos).
  it('accepts a 63-byte label', () => {
    const domain = `${'a'.repeat(63)}.cl`;
    expect(normalizeDomain(domain)).toBe(domain);
  });

  // Cualquier etiqueta de 64 octetos o más debe rechazarse antes de tocar el contrato o DNS.
  it('rejects a 64-byte label', () => {
    expectRebisError(() => normalizeDomain(`${'a'.repeat(64)}.cl`), 'INVALID_DOMAIN');
  });

  // Límite superior válido para la longitud total del nombre de dominio (253 octetos):
  // 3 etiquetas de 63 + 1 etiqueta de 61 + 3 puntos separadores = 253 bytes exactos.
  it('accepts a domain of exactly 253 bytes', () => {
    const domain = `${'a'.repeat(63)}.${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(61)}`;
    expect(domain.length).toBe(253);
    expect(normalizeDomain(domain)).toBe(domain);
  });

  // Cualquier dominio que supere los 253 octetos totales debe fallar con `INVALID_DOMAIN`.
  it('rejects a domain longer than 253 bytes', () => {
    const domain = `${['a', 'b', 'c', 'd'].map((char) => char.repeat(63)).join('.')}.cl`;
    expect(domain.length).toBeGreaterThan(253);
    expectRebisError(() => normalizeDomain(domain), 'INVALID_DOMAIN');
  });

  // Guardia de tipo frente a entradas nulas o no-string.
  it('rejects non-string input', () => {
    expectRebisError(() => normalizeDomain(null), 'INVALID_DOMAIN');
  });
});

describe('projectId', () => {
  // Recorre todos los vectores de `projectId`:
  // - Casos negativos (`vector.error`): direcciones malformadas o con checksum EIP-55 corrupto.
  // - Casos positivos (`vector.expected`): derivaciones contrastadas contra Foundry (`cast`).
  for (const vector of vectors.projectId) {
    const label = `${JSON.stringify(vector.domain)} / ${vector.admin}`;

    if (vector.error) {
      it(`rejects ${label}`, () => {
        expectRebisError(() => projectId(vector.domain, vector.admin), vector.error);
      });
    } else {
      it(`derives ${label}`, () => {
        expect(projectId(vector.domain, vector.admin)).toBe(vector.expected);
      });
    }
  }

  // Verifica la estructura interna de 32 bytes generada por `encodeProjectIdPreimage`
  // para asegurar que coincida con `abi.encode(string, address)` de Solidity:
  // - 96 bytes de cabecera (offset + address + string length) + 32 bytes de payload = 128 bytes.
  // - Byte 31 = 0x40 (offset de inicio del string dinámico).
  // - Bytes 44..63 = los 20 bytes de la dirección alineados a la derecha.
  // - Byte 95 = 12 (longitud en bytes de `"tudominio.cl"`).
  it('encodes ABI preimage with 32-byte word alignment', () => {
    const preimage = encodeProjectIdPreimage(
      'tudominio.cl',
      '0x1111111111111111111111111111111111111111',
    );
    expect(preimage).toBeInstanceOf(Uint8Array);
    expect(preimage.length).toBe(128);
    expect(preimage[31]).toBe(0x40);
    expect(preimage.slice(44, 64)).toEqual(new Uint8Array(20).fill(0x11));
    expect(preimage[95]).toBe(12);
  });
});

// SRIs conocidos usados en los manifiestos de prueba:
// - SRI_EMPTY: SHA-384 de "".
// - SRI_ABC: SHA-384 de "abc".
const SRI_EMPTY = 'sha384-OLBgp1GsljhM2TJ+sbHjaiH9txEUvgdDTAzHv2P24donTt6/529l+9Ua0vFImLlb';
const SRI_ABC = 'sha384-ywB1P0WjXou1oD1pmsZQBycsMqsO3tFjGotgWkP/W+2AhgcroefMI1i67KE0yCWn';

// Devuelve un manifiesto v2 válido y nuevo en cada llamada para que cada prueba
// negativa pueda modificar su propia copia sin interferir con las demás.
function validManifest() {
  return {
    schema: 2,
    chainId: 84532,
    registry: '0xcebc836226d5dda5706f07ee47024402bea60fd7',
    domain: 'randoribjj.cl',
    version: 'v1.0.0',
    builtAt: '2026-12-21T20:00:00Z',
    assets: { '/assets/index-D8x9kL.js': SRI_ABC },
    htmlProjection: SRI_ABC,
    inlineScripts: [],
    allowedExternalOrigins: [],
  };
}

describe('sha384Sri', () => {
  // Cada vector SRI se contrasta contra OpenSSL (`node:crypto.createHash`,
  // implementación independiente de `@noble/hashes`) y contra `sha384Sri`.
  // `""` y `"abc"` son los vectores oficiales NIST; los otros cubren scripts
  // inline con comillas y UTF-8 multibyte.
  for (const [index, vector] of vectors.sri.entries()) {
    it(`matches SRI vector #${index} against OpenSSL`, () => {
      const openssl = `sha384-${createHash('sha384')
        .update(vector.input, 'utf8')
        .digest('base64')}`;
      expect(openssl).toBe(vector.expected);
      expect(sha384Sri(vector.input)).toBe(vector.expected);
    });
  }

  // Contraste adicional contra WebCrypto, otra implementación independiente
  // (Node expone `subtle.digest` a través de `webcrypto`).
  it('matches WebCrypto SHA-384 for a UTF-8 script', async () => {
    const input = "const saludo = '\u00f1and\u00fa \u20ac';";
    const digest = await webcrypto.subtle.digest('SHA-384', new TextEncoder().encode(input));
    expect(sha384Sri(input)).toBe(`sha384-${Buffer.from(digest).toString('base64')}`);
  });

  // Prueba todas las formas de entrada binaria que puede recibir el verificador
  // (response.arrayBuffer(), un Uint8Array, un DataView o una vista con offset).
  it('hashes ArrayBuffer, typed arrays, DataView and subarrays', () => {
    const text = 'console.log("hola");';
    const expected = sha384Sri(text);
    const bytes = new TextEncoder().encode(text);

    expect(sha384Sri(bytes)).toBe(expected);
    expect(sha384Sri(bytes.buffer)).toBe(expected);
    expect(sha384Sri(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength))).toBe(
      expected,
    );

    // El subarray tiene offset 3: debe hashearse solo su ventana, no el buffer completo.
    const padded = new Uint8Array(bytes.length + 6);
    padded.set(bytes, 3);
    expect(sha384Sri(padded.subarray(3, 3 + bytes.length))).toBe(expected);
  });

  // Un ArrayBuffer creado en otro realm (iframe, worker, VM) no pasa `instanceof
  // ArrayBuffer`; la implementación lo detecta por `Object.prototype.toString`.
  it('accepts an ArrayBuffer from another realm', () => {
    const foreign = vm.runInNewContext('new Uint8Array([97, 98, 99]).buffer');
    expect(foreign instanceof ArrayBuffer).toBe(false);
    expect(sha384Sri(foreign)).toBe(SRI_ABC);
  });

  it('rejects unsupported input types', () => {
    expectRebisError(() => sha384Sri(null), 'INVALID_SRI');
    expectRebisError(() => sha384Sri(123), 'INVALID_SRI');
  });

  it('rejects fake ArrayBuffers and detached buffers with INVALID_SRI', () => {
    expectRebisError(() => sha384Sri({ [Symbol.toStringTag]: 'ArrayBuffer' }), 'INVALID_SRI');
    expectRebisError(
      () =>
        sha384Sri({
          [Symbol.toStringTag]: 'ArrayBuffer',
          length: 3,
          0: 97,
          1: 98,
          2: 99,
        }),
      'INVALID_SRI',
    );

    const detached = new ArrayBuffer(8);
    structuredClone(detached, { transfer: [detached] });
    expectRebisError(() => sha384Sri(detached), 'INVALID_SRI');
  });
});

describe('isValidSri', () => {
  // Valida solo la forma (`sha384-` + 64 base64), no recalcula el digest.
  it('accepts only sha384- followed by 64 base64 characters', () => {
    expect(isValidSri(SRI_EMPTY)).toBe(true);
    expect(isValidSri('sha384-')).toBe(false);
    expect(isValidSri(`sha256-${'A'.repeat(64)}`)).toBe(false);
    expect(isValidSri(`${SRI_EMPTY}=`)).toBe(false);
    expect(isValidSri(SRI_EMPTY.replace('sha384-', 'SHA384-'))).toBe(false);
    expect(isValidSri(null)).toBe(false);
    expect(isValidSri(123)).toBe(false);
  });
});

describe('canonicalizeJson', () => {
  for (const [index, vector] of vectors.jcs.entries()) {
    if (vector.error) {
      it(`rejects JCS vector #${index}`, () => {
        expectRebisError(() => canonicalizeJson(vector.input), vector.error);
      });
    } else {
      it(`matches JCS vector #${index}`, () => {
        expect(canonicalizeJson(vector.input)).toBe(vector.expected);
      });
    }
  }

  // `undefined`, NaN, Infinity y BigInt no existen en JSON: deben fallar con
  // `INVALID_JSON` en vez de producir un string inestable.
  it('rejects values that are not valid JSON', () => {
    expectRebisError(() => canonicalizeJson(undefined), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson(NaN), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson(Infinity), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson(1n), 'INVALID_JSON');
  });

  // Los valores fuera del modelo JSON también deben rechazarse cuando están
  // anidados, no solo en el nivel superior.
  it('rejects non-JSON values nested in objects and arrays', () => {
    expectRebisError(() => canonicalizeJson([undefined]), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson([, 1]), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson({ a: undefined }), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson({ a: () => {} }), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson({ a: Symbol('x') }), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson(new Date('2026-01-01T00:00:00Z')), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson({ toJSON: () => 'x' }), 'INVALID_JSON');

    const circular = {};
    circular.self = circular;
    expectRebisError(() => canonicalizeJson(circular), 'INVALID_JSON');

    const withGetter = Object.create(null);
    Object.defineProperty(withGetter, 'a', { enumerable: true, get: () => 1 });
    expectRebisError(() => canonicalizeJson(withGetter), 'INVALID_JSON');
  });

  // Los objetos planos de otro realm y los de prototipo nulo siguen siendo
  // entradas JSON válidas.
  it('accepts plain objects from another realm and null-prototype objects', () => {
    const foreign = vm.runInNewContext('({ b: 1, a: [2] })');
    expect(canonicalizeJson(foreign)).toBe('{"a":[2],"b":1}');

    const nullProto = Object.create(null);
    nullProto.z = 1;
    nullProto.a = 2;
    expect(canonicalizeJson(nullProto)).toBe('{"a":2,"z":1}');
  });

  // JSON puro no distingue -0 de 0 (`JSON.parse` lo pierde), por eso el caso
  // clásico de RFC 8785 se prueba con el literal JavaScript explícito.
  it('serializes negative zero as 0 (RFC 8785)', () => {
    expect(canonicalizeJson({ negZero: -0 })).toBe('{"negZero":0}');
  });

  // RFC 8785 §3.2.2.2: un surrogate UTF-16 huérfano no representa un carácter
  // Unicode válido. Debe rechazarse tanto en valores como en claves de objeto.
  it('rejects lone UTF-16 surrogates in values and keys', () => {
    expectRebisError(() => canonicalizeJson('\ud800'), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson(['ok', '\udc00']), 'INVALID_JSON');
    expectRebisError(() => canonicalizeJson({ '\ud800': 1 }), 'INVALID_JSON');
  });

  // Un par alto+bajo válido (emoji) y una barra literal seguida de `ud800` no
  // son surrogates huérfanos y deben seguir siendo canonicalizables.
  it('allows valid surrogate pairs and escaped backslashes', () => {
    expect(canonicalizeJson('\ud83d\ude00')).toBe('"\ud83d\ude00"');
    expect(canonicalizeJson('\\ud800')).toBe('"\\\\ud800"');
  });
});

describe('canonicalizeManifest', () => {
  // Verifica tres propiedades: no se muta la entrada, se devuelven objetos
  // nuevos (para que JCS no dependa de referencias compartidas) y los arreglos
  // quedan deduplicados y ordenados por unidades UTF-16.
  it('returns a normalized copy without mutating the input', () => {
    const input = {
      ...validManifest(),
      assets: {
        '/assets/index-B2m4qP.css': SRI_EMPTY,
        '/assets/index-D8x9kL.js': SRI_ABC,
      },
      inlineScripts: [SRI_ABC, SRI_EMPTY, SRI_ABC],
      allowedExternalOrigins: [
        'https://static.cloudflareinsights.com',
        'https://cdn.example.com',
        'https://cdn.example.com',
      ],
    };
    const snapshot = JSON.stringify(input);
    const normalized = canonicalizeManifest(input);

    expect(JSON.stringify(input)).toBe(snapshot);
    expect(normalized).not.toBe(input);
    expect(normalized.assets).not.toBe(input.assets);
    // `.sort()` usa unidades UTF-16: 'O' (SRI_EMPTY) va antes que 'y' (SRI_ABC).
    expect(normalized.inlineScripts).toEqual([SRI_EMPTY, SRI_ABC]);
    expect(normalized.allowedExternalOrigins).toEqual([
      'https://cdn.example.com',
      'https://static.cloudflareinsights.com',
    ]);
  });

  // Cada caso construye su propio manifiesto y verifica que el rechazo sea
  // `RebisError('INVALID_MANIFEST')`, nunca un error genérico de JavaScript.
  const invalidCases = [
    ['non-object manifest', () => null],
    ['array manifest', () => []],
    [
      'missing field',
      () => {
        const manifest = validManifest();
        delete manifest.version;
        return manifest;
      },
    ],
    ['unknown field', () => ({ ...validManifest(), extra: true })],
    ['wrong schema', () => ({ ...validManifest(), schema: 1 })],
    ['unsupported chainId', () => ({ ...validManifest(), chainId: 1 })],
    [
      'uppercase registry',
      () => ({
        ...validManifest(),
        registry: '0xCEBC836226D5DDA5706F07EE47024402BEA60FD7',
      }),
    ],
    ['non-normalized domain', () => ({ ...validManifest(), domain: 'Randoribjj.cl' })],
    ['invalid domain', () => ({ ...validManifest(), domain: 'https://randoribjj.cl' })],
    [
      'version longer than 64 UTF-8 bytes',
      () => ({ ...validManifest(), version: '\u00f1'.repeat(33) }),
    ],
    ['version with lone surrogate', () => ({ ...validManifest(), version: 'v1\ud800' })],
    ['non-string version', () => ({ ...validManifest(), version: 1 })],
    [
      'builtAt with milliseconds',
      () => ({ ...validManifest(), builtAt: '2026-12-21T20:00:00.000Z' }),
    ],
    ['builtAt with offset', () => ({ ...validManifest(), builtAt: '2026-12-21T20:00:00+00:00' })],
    [
      'builtAt with impossible date',
      () => ({ ...validManifest(), builtAt: '2026-02-30T00:00:00Z' }),
    ],
    ['assets not an object', () => ({ ...validManifest(), assets: [] })],
    ['assets as Date', () => ({ ...validManifest(), assets: new Date('2026-01-01T00:00:00Z') })],
    ['assets as Map', () => ({ ...validManifest(), assets: new Map() })],
    [
      'asset entry backed by getter',
      () => {
        const assets = {};
        Object.defineProperty(assets, '/assets/app.js', {
          enumerable: true,
          get: () => SRI_ABC,
        });
        return { ...validManifest(), assets };
      },
    ],
    [
      'manifest field backed by getter',
      () => {
        const manifest = validManifest();
        Object.defineProperty(manifest, 'version', {
          enumerable: true,
          get: () => 'v1.0.0',
        });
        return manifest;
      },
    ],
    ['manifest with symbol key', () => ({ ...validManifest(), [Symbol('extra')]: true })],
    [
      'sparse inlineScripts',
      () => {
        const inlineScripts = new Array(2);
        inlineScripts[1] = SRI_ABC;
        return { ...validManifest(), inlineScripts };
      },
    ],
    [
      'sparse allowedExternalOrigins',
      () => {
        const allowedExternalOrigins = new Array(2);
        allowedExternalOrigins[0] = 'https://cdn.example.com';
        return { ...validManifest(), allowedExternalOrigins };
      },
    ],
    ['relative asset path', () => ({ ...validManifest(), assets: { 'assets/app.js': SRI_ABC } })],
    [
      'asset path with double slash',
      () => ({ ...validManifest(), assets: { '/assets//app.js': SRI_ABC } }),
    ],
    [
      'asset path with query',
      () => ({ ...validManifest(), assets: { '/assets/app.js?v=1': SRI_ABC } }),
    ],
    [
      'asset path with backslash',
      () => ({ ...validManifest(), assets: { '/assets\\app.js': SRI_ABC } }),
    ],
    [
      'asset path with lowercase percent',
      () => ({ ...validManifest(), assets: { '/assets/%c3%b1.js': SRI_ABC } }),
    ],
    [
      'asset path with dot-dot segment',
      () => ({ ...validManifest(), assets: { '/assets/../app.js': SRI_ABC } }),
    ],
    [
      'asset path with encoded dot-dot',
      () => ({ ...validManifest(), assets: { '/assets/%2e%2e/app.js': SRI_ABC } }),
    ],
    [
      'asset path with encoded dot segment',
      () => ({ ...validManifest(), assets: { '/assets/%2E/app.js': SRI_ABC } }),
    ],
    [
      'asset path with uppercase encoded dot-dot',
      () => ({ ...validManifest(), assets: { '/assets/%2E%2E/app.js': SRI_ABC } }),
    ],
    [
      'asset path with double quote',
      () => ({ ...validManifest(), assets: { '/assets/a"b.js': SRI_ABC } }),
    ],
    [
      'asset path with caret',
      () => ({ ...validManifest(), assets: { '/assets/a^b.js': SRI_ABC } }),
    ],
    [
      'non-ASCII asset path',
      () => ({ ...validManifest(), assets: { '/assets/\u00f1.js': SRI_ABC } }),
    ],
    [
      'invalid asset SRI',
      () => ({ ...validManifest(), assets: { '/assets/app.js': 'sha384-invalid' } }),
    ],
    ['invalid htmlProjection', () => ({ ...validManifest(), htmlProjection: 'sha384-invalid' })],
    ['inlineScripts not an array', () => ({ ...validManifest(), inlineScripts: 'x' })],
    [
      'invalid inlineScripts element',
      () => ({ ...validManifest(), inlineScripts: ['sha384-invalid'] }),
    ],
    [
      'allowedExternalOrigins not an array',
      () => ({ ...validManifest(), allowedExternalOrigins: 'https://cdn.example.com' }),
    ],
    [
      'http origin',
      () => ({ ...validManifest(), allowedExternalOrigins: ['http://cdn.example.com'] }),
    ],
    [
      'origin with trailing slash',
      () => ({ ...validManifest(), allowedExternalOrigins: ['https://cdn.example.com/'] }),
    ],
    [
      'origin with uppercase host',
      () => ({ ...validManifest(), allowedExternalOrigins: ['https://CDN.example.com'] }),
    ],
    [
      'origin with port 0',
      () => ({ ...validManifest(), allowedExternalOrigins: ['https://cdn.example.com:0'] }),
    ],
    [
      'origin with default port',
      () => ({
        ...validManifest(),
        allowedExternalOrigins: ['https://cdn.example.com:443'],
      }),
    ],
    [
      'origin with userinfo',
      () => ({
        ...validManifest(),
        allowedExternalOrigins: ['https://user@cdn.example.com'],
      }),
    ],
  ];

  for (const [label, buildManifest] of invalidCases) {
    it(`rejects ${label}`, () => {
      expectRebisError(() => canonicalizeManifest(buildManifest()), 'INVALID_MANIFEST');
    });
  }

  // Los objetos de prototipo nulo y los pares UTF-16 válidos siguen siendo
  // entradas válidas del manifiesto.
  it('accepts null-prototype assets and a valid surrogate pair in version', () => {
    const assets = Object.create(null);
    assets['/assets/app.js'] = SRI_ABC;

    const normalized = canonicalizeManifest({
      ...validManifest(),
      version: 'v1-\ud83d\ude00',
      assets,
    });

    expect(normalized.version).toBe('v1-\ud83d\ude00');
    expect(normalized.assets).toEqual({ '/assets/app.js': SRI_ABC });
    expect(normalized.assets).not.toBe(assets);
  });
});

describe('manifestHash', () => {
  // Los positivos deben coincidir con los hashes validados contra `cast keccak`;
  // los negativos deben fallar antes de hashear.
  for (const [index, vector] of vectors.manifestHash.entries()) {
    if (vector.error) {
      it(`rejects invalid manifest vector #${index}`, () => {
        expectRebisError(() => manifestHash(vector.manifest), vector.error);
      });
    } else {
      it(`matches manifest vector #${index}`, () => {
        const canonical = canonicalizeJson(canonicalizeManifest(vector.manifest));
        expect(canonical).toBe(vector.expectedCanonical);
        expect(manifestHash(vector.manifest)).toBe(vector.expected);
      });
    }
  }
});

describe('manifest.schema.json', () => {
  const pathPattern = new RegExp(manifestSchema.properties.assets.propertyNames.pattern);
  const originPattern = new RegExp(manifestSchema.properties.allowedExternalOrigins.items.pattern);

  // El enum de chainId del schema debe coincidir con las redes soportadas.
  it('restricts chainId to Base and Base Sepolia', () => {
    expect(manifestSchema.properties.chainId.enum).toEqual([8453, 84532]);
  });

  // Los patrones del schema deben aceptar las rutas y orígenes válidos y
  // rechazar las variantes que core bloquea.
  it('matches core rules for asset paths', () => {
    for (const path of ['/', '/assets/index-D8x9kL.js', '/assets/%C3%B1.css', '/assets/%2F/x.js']) {
      expect(pathPattern.test(path), path).toBe(true);
    }
    for (const path of [
      '',
      'assets/app.js',
      '//evil.com/x',
      '/assets//app.js',
      '/assets/app.js?v=1',
      '/assets/app.js#x',
      '/assets\\app.js',
      '/assets/%c3%b1.js',
      '/assets/../app.js',
      '/assets/%2E/app.js',
      '/assets/%2E%2E/app.js',
      '/assets/.%2E/app.js',
      '/assets/a"b.js',
      '/assets/a<b.js',
      '/assets/a^b.js',
      '/assets/a b.js',
      '/assets/\u00f1.js',
    ]) {
      expect(pathPattern.test(path), path).toBe(false);
    }
  });

  it('matches core rules for external origins', () => {
    for (const origin of [
      'https://cdn.example.com',
      'https://cdn.example.com:8443',
      'https://localhost',
      'https://127.0.0.1',
      'https://a-b.example.com:65535',
    ]) {
      expect(originPattern.test(origin), origin).toBe(true);
    }
    for (const origin of [
      'http://cdn.example.com',
      'https://cdn.example.com/',
      'https://CDN.example.com',
      'https://cdn.example.com:0',
      'https://cdn.example.com:443',
      'https://cdn.example.com:65536',
      'https://a..b',
      'https://-a.com',
      'https://user@cdn.example.com',
      'https://cdn.example.com:99999',
    ]) {
      expect(originPattern.test(origin), origin).toBe(false);
    }
  });
});
