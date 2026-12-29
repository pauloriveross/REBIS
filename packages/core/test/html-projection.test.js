import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { canonicalizeJson, projectHtml, sha384Sri } from '../src/index.js';
import { expectRebisError, vectors } from './helpers.js';

describe('projectHtml', () => {
  const DOMAIN = 'tudominio.cl';

  // Lee un fixture versionado en `fixtures/` resolviendo la ruta desde este test.
  // Se devuelve el Buffer crudo para ejercitar también el decodificador binario
  // (BOM, meta charset y `fatal: true`) en todos los tests.
  function fixture(name) {
    return readFileSync(new URL(`../../../fixtures/${name}`, import.meta.url));
  }

  // Atajo para todas las pruebas que usan el dominio canónico de ejemplo.
  function project(html, options = {}) {
    return projectHtml(html, { domain: DOMAIN, ...options });
  }

  // 1. Vectores: cada fixture se contrasta con `expected`, su JCS y el hash
  //    calculados por una herramienta independiente (ver `verify-vectors.mjs`).
  for (const vector of vectors.htmlProjection) {
    it(`matches htmlProjection vector ${vector.fixture}`, () => {
      const result = projectHtml(fixture(vector.fixture), {
        domain: vector.domain,
        allowedExternalOrigins: vector.allowedExternalOrigins ?? [],
        localAllowedExternalOrigins: vector.localAllowedExternalOrigins ?? [],
        allowedElements: vector.allowedElements ?? [],
      });

      expect(result.projection).toEqual(vector.expected);
      expect(canonicalizeJson(result.projection)).toBe(vector.expectedCanonical);
      expect(result.inlineScripts).toEqual(vector.inlineScripts);
      expect(result.htmlProjection).toBe(vector.hash);
    });
  }

  // 2. Comportamiento de los fixtures de hosting que la spec menciona.
  it('keeps Cloudflare Web Analytics as an external OK resource when allowed', () => {
    const allowed = project(fixture('cloudflare-analytics.html'), {
      allowedExternalOrigins: ['https://static.cloudflareinsights.com'],
    });
    const denied = project(fixture('cloudflare-analytics.html'));

    expect(allowed.externalResources).toEqual([
      {
        tag: 'script',
        url: 'https://static.cloudflareinsights.com/beacon.min.js',
        origin: 'https://static.cloudflareinsights.com',
        subject: 'script',
        status: 'OK',
        allowedBy: 'manifest',
      },
    ]);
    expect(allowed.findings).toEqual([]);
    expect(allowed.htmlProjection).toBe(project(fixture('cloudflare-clean.html')).htmlProjection);

    expect(denied.externalResources).toEqual([
      expect.objectContaining({
        origin: 'https://static.cloudflareinsights.com',
        status: 'FAIL',
        allowedBy: null,
      }),
    ]);
  });

  it('shows Rocket Loader breaking the projection and the external loader check', () => {
    const clean = project(fixture('cloudflare-clean.html'));
    const rocket = project(fixture('cloudflare-rocket-loader.html'));

    // El script real quedó en data-rocketsrc: no entra en la proyección.
    expect(rocket.projection.map((entry) => entry.url)).toEqual(['/assets/index-B2m4qP.css']);
    expect(rocket.projection.some((entry) => entry.url === '/assets/index-D8x9kL.js')).toBe(false);

    // El loader de Rocket Loader es externo y no está permitido por defecto.
    expect(rocket.externalResources).toEqual([
      {
        tag: 'script',
        url: 'https://ajax.cloudflare.com/cdn-cgi/scripts/7d0fa10a/cloudflare-static/rocket-loader.min.js',
        origin: 'https://ajax.cloudflare.com',
        subject: 'script',
        status: 'FAIL',
        allowedBy: null,
      },
    ]);
    expect(rocket.htmlProjection).not.toBe(clean.htmlProjection);
  });

  // 3. Un fixture por regla de rechazo de §7. Cada uno debe producir el
  //    hallazgo exacto con estado FAIL y sin exenciones.
  const denyFixtures = [
    ['deny-base.html', [{ code: 'HTML_BASE', status: 'FAIL', subject: 'base' }]],
    ['deny-meta-refresh.html', [{ code: 'HTML_META_REFRESH', status: 'FAIL', subject: 'meta' }]],
    [
      'deny-iframe-external.html',
      [
        {
          code: 'HTML_EXTERNAL_FRAME',
          attribute: 'src',
          origin: 'https://evil.example',
          status: 'FAIL',
          subject: 'iframe',
        },
      ],
    ],
    [
      'deny-object-embed-external.html',
      [
        {
          code: 'HTML_EXTERNAL_EMBED',
          attribute: 'data',
          origin: 'https://evil.example',
          status: 'FAIL',
          subject: 'object',
        },
        {
          code: 'HTML_EXTERNAL_EMBED',
          attribute: 'src',
          origin: 'https://evil.example',
          status: 'FAIL',
          subject: 'embed',
        },
      ],
    ],
    [
      'deny-form-external.html',
      [
        {
          code: 'HTML_EXTERNAL_FORM',
          attribute: 'action',
          origin: 'https://evil.example',
          status: 'FAIL',
          subject: 'form',
        },
      ],
    ],
    [
      'deny-inline-handler.html',
      [{ code: 'HTML_INLINE_HANDLER', attribute: 'onclick', status: 'FAIL', subject: 'button' }],
    ],
    [
      'deny-javascript-url.html',
      [{ code: 'HTML_JAVASCRIPT_URL', attribute: 'href', status: 'FAIL', subject: 'a' }],
    ],
    [
      'deny-data-url.html',
      [{ code: 'HTML_DENY_RULE', attribute: 'href', status: 'FAIL', subject: 'a' }],
    ],
    ['deny-srcdoc.html', [{ code: 'HTML_SRCDOC', status: 'FAIL', subject: 'iframe' }]],
    ['deny-svg-script.html', [{ code: 'HTML_SVG_SCRIPT', status: 'FAIL', subject: 'script' }]],
  ];

  for (const [name, expectedFindings] of denyFixtures) {
    it(`rejects ${name}`, () => {
      const result = project(fixture(name));
      expect(result.findings).toEqual(expectedFindings);
    });
  }

  // 4. Entradas de proyección: solo script[src] y link[href] ejecutables del
  //    mismo origen; normalización exacta de atributos y orden canónico.
  it('normalizes attributes, rel tokens and executable link types', () => {
    const html = `
      <script src="/a.js" integrity="  sha384-aaa   sha384-bbb  " crossorigin=" AnOnYmOuS " type=" Module " rel="ignored"></script>
      <script src="/b.js" crossorigin></script>
      <script src="/c.js" crossorigin="use-credentials"></script>
      <link rel="StyleSheet Preload" href="/s.css" type="TEXT/CSS" crossorigin="">
      <link rel="preload" as="SCRIPT" href="/p.js">
      <link rel="preload" as=" script " href="/p2.js">
      <link rel="preload" as="Style" href="/ps.css">
      <link rel="preload" as="font" href="/font.woff2">
      <link rel="modulepreload" href="/m.js">
      <link rel="icon" href="/i.ico">
      <link rel="manifest" href="/m.webmanifest">
      <link rel="canonical" href="/">
      <link rel="alternate" href="/alt">
      <link rel="prefetch" href="/prefetch.js">
      <link rel="dns-prefetch" href="//cdn.example.com">
      <link rel="preconnect" href="https://cdn.example.com">
    `;
    const result = project(html);

    expect(result.findings).toEqual([]);
    expect(result.externalResources).toEqual([]);
    expect(result.projection).toEqual([
      {
        tag: 'link',
        url: '/m.js',
        integrity: null,
        crossorigin: null,
        type: null,
        rel: 'modulepreload',
      },
      {
        tag: 'link',
        url: '/p.js',
        integrity: null,
        crossorigin: null,
        type: null,
        rel: 'preload',
      },
      {
        tag: 'link',
        url: '/p2.js',
        integrity: null,
        crossorigin: null,
        type: null,
        rel: 'preload',
      },
      {
        tag: 'link',
        url: '/ps.css',
        integrity: null,
        crossorigin: null,
        type: null,
        rel: 'preload',
      },
      {
        tag: 'link',
        url: '/s.css',
        integrity: null,
        crossorigin: 'anonymous',
        type: 'text/css',
        rel: 'preload stylesheet',
      },
      {
        tag: 'script',
        url: '/a.js',
        integrity: 'sha384-aaa sha384-bbb',
        crossorigin: 'anonymous',
        type: 'module',
        rel: null,
      },
      {
        tag: 'script',
        url: '/b.js',
        integrity: null,
        crossorigin: 'anonymous',
        type: null,
        rel: null,
      },
      {
        tag: 'script',
        url: '/c.js',
        integrity: null,
        crossorigin: 'use-credentials',
        type: null,
        rel: null,
      },
    ]);
  });

  it('rejects unknown crossorigin values and omits the entry', () => {
    const result = project(`
      <script src="/a.js" crossorigin="foo"></script>
      <link rel="stylesheet" href="/a.css" crossorigin="use-credentials extra">
      <script src="/ok.js" crossorigin="anonymous"></script>
    `);

    expect(result.projection.map((entry) => entry.url)).toEqual(['/ok.js']);
    expect(result.findings).toEqual([
      {
        code: 'HTML_INVALID_CROSSORIGIN',
        attribute: 'crossorigin',
        status: 'FAIL',
        subject: 'script',
      },
      {
        code: 'HTML_INVALID_CROSSORIGIN',
        attribute: 'crossorigin',
        status: 'FAIL',
        subject: 'link',
      },
    ]);
  });

  it('sorts entries null-first and keeps duplicates', () => {
    const html = `
      <script src="/a.js" integrity="sha384-zzz"></script>
      <script src="/a.js"></script>
      <script src="/a.js" integrity="sha384-aaa" crossorigin="use-credentials"></script>
      <script src="/a.js" integrity="sha384-aaa" crossorigin></script>
    `;
    const result = project(html);

    expect(result.projection.map((entry) => [entry.integrity, entry.crossorigin])).toEqual([
      [null, null],
      ['sha384-aaa', 'anonymous'],
      ['sha384-aaa', 'use-credentials'],
      ['sha384-zzz', null],
    ]);
    expect(result.projection).toHaveLength(4);
  });

  it('projects same-origin URLs, drops query/fragment and rejects invalid paths', () => {
    const html = `
      <script src="/assets/app.js?v=1#frag"></script>
      <script src="https://tudominio.cl/assets/abs.js"></script>
      <script src="https://tudominio.cl:443/assets/explicit.js"></script>
      <script src="https://www.tudominio.cl/assets/other.js"></script>
      <script src="http://tudominio.cl/assets/insecure.js"></script>
      <script src="https://tudominio.cl:8443/assets/port.js"></script>
      <script src="//cdn.example.com/lib.js"></script>
      <link rel="stylesheet" href="/assets/./dot.js">
      <link rel="stylesheet" href="/assets/../dotdot.js">
      <link rel="stylesheet" href="/assets/%2e%2e/enc.js">
      <link rel="stylesheet" href="/assets/%zz.js">
      <script src=""></script>
    `;
    const result = project(html);

    expect(result.projection.map((entry) => entry.url)).toEqual([
      '/assets/abs.js',
      '/assets/app.js',
      '/assets/explicit.js',
    ]);
    expect(
      result.externalResources.map((entry) => [entry.url, entry.origin, entry.status]),
    ).toEqual([
      ['https://www.tudominio.cl/assets/other.js', 'https://www.tudominio.cl', 'FAIL'],
      ['http://tudominio.cl/assets/insecure.js', 'http://tudominio.cl', 'FAIL'],
      ['https://tudominio.cl:8443/assets/port.js', 'https://tudominio.cl:8443', 'FAIL'],
      ['https://cdn.example.com/lib.js', 'https://cdn.example.com', 'FAIL'],
    ]);
    expect(result.findings.map((finding) => finding.code)).toEqual([
      'HTML_INVALID_PATH',
      'HTML_INVALID_PATH',
      'HTML_INVALID_PATH',
      'HTML_INVALID_PATH',
      'HTML_EMPTY_URL',
    ]);
  });

  it('rejects dot segments hidden behind backslashes or percent encoding', () => {
    const result = project(`
      <script src="/assets/..\\escape.js"></script>
      <script src="/assets/%2E/encoded-dot.js"></script>
      <script src="/assets/%2E%2E/encoded-dotdot.js"></script>
    `);

    expect(result.projection).toEqual([]);
    expect(result.findings.map((finding) => finding.code)).toEqual([
      'HTML_INVALID_PATH',
      'HTML_INVALID_PATH',
      'HTML_INVALID_PATH',
    ]);
  });

  it('handles scheme-like values, double-encoded dots and whitespace around URLs', () => {
    const result = project(`
      <script src="foo:bar/../baz.js"></script>
      <script src="foo:.."></script>
      <script src="/assets/%252e%252e/app.js"></script>
      <script src="  /assets/../trimmed.js  "></script>
      <script src="https://tudominio.cl\\..\\secret.js"></script>
    `);

    expect(result.projection).toEqual([
      {
        tag: 'script',
        url: '/assets/%252e%252e/app.js',
        integrity: null,
        crossorigin: null,
        type: null,
        rel: null,
      },
    ]);
    expect(result.externalResources).toEqual([
      {
        tag: 'script',
        url: 'foo:bar/../baz.js',
        origin: 'null',
        subject: 'script',
        status: 'FAIL',
        allowedBy: null,
      },
      {
        tag: 'script',
        url: 'foo:..',
        origin: 'null',
        subject: 'script',
        status: 'FAIL',
        allowedBy: null,
      },
    ]);
    expect(result.findings.map((finding) => finding.code)).toEqual([
      'HTML_INVALID_PATH',
      'HTML_INVALID_PATH',
    ]);
  });

  it('keeps script[src] entries regardless of type but ignores data-rocketsrc', () => {
    const result = project(`
      <script type="text/rocketscript" src="/assets/app.js"></script>
      <script type="application/json" src="/assets/data.json"></script>
      <script type="text/rocketscript" data-rocketsrc="/assets/hidden.js"></script>
    `);

    expect(result.projection).toEqual([
      {
        tag: 'script',
        url: '/assets/app.js',
        integrity: null,
        crossorigin: null,
        type: 'text/rocketscript',
        rel: null,
      },
      {
        tag: 'script',
        url: '/assets/data.json',
        integrity: null,
        crossorigin: null,
        type: 'application/json',
        rel: null,
      },
    ]);
    expect(result.inlineScripts).toEqual([]);
  });

  // 5. Recursos externos: OK si están en el manifiesto, WARN si solo en la
  //    configuración local, FAIL si no están en ninguna lista.
  it('classifies external script/link origins against manifest and local lists', () => {
    const html = `
      <script src="https://cdn.example.com/a.js"></script>
      <link rel="stylesheet" href="https://cdn.example.com/a.css">
      <link rel="stylesheet" href="https://fonts.example.com/f.css">
      <link rel="stylesheet" href="https://evil.example/x.css">
      <link rel="icon" href="https://icon.example/favicon.ico">
    `;
    const result = project(html, {
      allowedExternalOrigins: ['https://cdn.example.com'],
      localAllowedExternalOrigins: ['https://fonts.example.com'],
    });

    expect(result.projection).toEqual([]);
    expect(
      result.externalResources.map((entry) => [
        entry.tag,
        entry.origin,
        entry.status,
        entry.allowedBy,
      ]),
    ).toEqual([
      ['script', 'https://cdn.example.com', 'OK', 'manifest'],
      ['link', 'https://cdn.example.com', 'OK', 'manifest'],
      ['link', 'https://fonts.example.com', 'WARN', 'local'],
      ['link', 'https://evil.example', 'FAIL', null],
    ]);
  });

  it('rejects invalid crossorigin on external resources too', () => {
    const result = project(
      '<script src="https://cdn.example.com/a.js" crossorigin="bad"></script>',
      {
        allowedExternalOrigins: ['https://cdn.example.com'],
      },
    );

    expect(result.externalResources).toEqual([]);
    expect(result.findings).toEqual([
      {
        code: 'HTML_INVALID_CROSSORIGIN',
        attribute: 'crossorigin',
        status: 'FAIL',
        subject: 'script',
      },
    ]);
  });

  // 6. Scripts inline: tipos ejecutables, hashing sobre textContent, dedupe,
  //    orden, normalización CRLF/CR y entidades literales.
  it('hashes only executable inline scripts, deduplicates and sorts them', () => {
    const html = `
      <script></script>
      <script> </script>
      <script type="text/javascript">same()</script>
      <script type="application/javascript">same()</script>
      <script type=" TEXT/ECMASCRIPT ">e()</script>
      <script type="application/ecmascript">m()</script>
      <script type="module">mod()</script>
      <script type="application/json">{"a":1}</script>
      <script type="text/template"><b>x</b></script>
      <script type="importmap">{"imports":{}}</script>
      <script type="text/rocketscript">rocket()</script>
      <script src="/assets/lib.js">ignoredInline()</script>
    `;
    const result = project(html);
    const expected = [...new Set(['', ' ', 'same()', 'e()', 'm()', 'mod()'].map(sha384Sri))].sort();

    expect(result.inlineScripts).toEqual(expected);
    expect(result.projection).toHaveLength(1);
    expect(result.projection[0].url).toBe('/assets/lib.js');
  });

  it('normalizes CRLF/CR to LF and keeps HTML entities literal inside scripts', () => {
    const lf = project('<script>a\nb</script>');
    const crlf = project('<script>a\r\nb</script>');
    const cr = project('<script>a\rb</script>');

    expect(lf.inlineScripts).toEqual([sha384Sri('a\nb')]);
    expect(crlf.inlineScripts).toEqual(lf.inlineScripts);
    expect(cr.inlineScripts).toEqual(lf.inlineScripts);

    const entity = project('<script>if (a &amp;&amp; b) {}</script>');
    expect(entity.inlineScripts).toEqual([sha384Sri('if (a &amp;&amp; b) {}')]);
  });

  // 7. Reglas de rechazo adicionales y su exención local.
  it('rejects base and meta refresh variants, including inside templates', () => {
    const result = project(`
      <template><base href="https://evil.example/"></template>
      <meta http-equiv=" Refresh " content="0;url=https://evil.example/">
    `);

    expect(result.findings).toEqual([
      { code: 'HTML_BASE', status: 'FAIL', subject: 'base' },
      { code: 'HTML_META_REFRESH', status: 'FAIL', subject: 'meta' },
    ]);
  });

  it('rejects dangerous URL schemes after decoding entities and stripping controls', () => {
    const cases = [
      ['<a href="javascript:alert(1)">x</a>', 'HTML_JAVASCRIPT_URL', 'href'],
      ['<a href="  java&#9;script:alert(1)">x</a>', 'HTML_JAVASCRIPT_URL', 'href'],
      ['<a href="&#106;avascript:alert(1)">x</a>', 'HTML_JAVASCRIPT_URL', 'href'],
      ['<a href="javascript&#58;alert(1)">x</a>', 'HTML_JAVASCRIPT_URL', 'href'],
      ['<a href="vbscript:msgbox(1)">x</a>', 'HTML_JAVASCRIPT_URL', 'href'],
      ['<form action="data:text/html,x"></form>', 'HTML_DENY_RULE', 'action'],
      [
        '<button formaction="blob:https://tudominio.cl/x">x</button>',
        'HTML_DENY_RULE',
        'formaction',
      ],
      ['<img src="data:image/svg+xml,x">', 'HTML_DENY_RULE', 'src'],
      ['<object data="&#x6a;avascript:alert(1)"></object>', 'HTML_JAVASCRIPT_URL', 'data'],
      ['<script src="java&#10;script:alert(1)"></script>', 'HTML_JAVASCRIPT_URL', 'src'],
    ];

    for (const [html, code, attribute] of cases) {
      const result = project(html);
      expect(result.projection, html).toEqual([]);
      expect(result.findings, html).toEqual([
        { code, attribute, status: 'FAIL', subject: expect.any(String) },
      ]);
    }
  });

  it('rejects same-origin iframes, inline handlers and SVG/MathML scripts', () => {
    const result = project(`
      <iframe src="/local-frame.html"></iframe>
      <img src="/avatar.png" onerror="this.remove()">
      <svg><script>alert(1)</script></svg>
      <math><script>alert(2)</script></math>
    `);

    expect(result.findings).toEqual([
      {
        code: 'HTML_EXTERNAL_FRAME',
        attribute: 'src',
        origin: 'https://tudominio.cl',
        status: 'FAIL',
        subject: 'iframe',
      },
      { code: 'HTML_INLINE_HANDLER', attribute: 'onerror', status: 'FAIL', subject: 'img' },
      { code: 'HTML_SVG_SCRIPT', status: 'FAIL', subject: 'script' },
      { code: 'HTML_SVG_SCRIPT', status: 'FAIL', subject: 'script' },
    ]);
    expect(result.inlineScripts).toEqual([]);
  });

  it('allows same-origin forms and rejects same-origin object/embed like iframes', () => {
    const sameOrigin = project(`
      <form action="/submit"></form>
      <object data="/movie.swf"></object>
      <embed src="/movie.swf">
    `);
    expect(sameOrigin.findings).toEqual([
      {
        code: 'HTML_EXTERNAL_EMBED',
        attribute: 'data',
        origin: 'https://tudominio.cl',
        status: 'FAIL',
        subject: 'object',
      },
      {
        code: 'HTML_EXTERNAL_EMBED',
        attribute: 'src',
        origin: 'https://tudominio.cl',
        status: 'FAIL',
        subject: 'embed',
      },
    ]);

    const exempt = project('<object data="/movie.swf"></object>', {
      allowedElements: ['object'],
    });
    expect(exempt.findings).toEqual([
      {
        code: 'HTML_EXTERNAL_EMBED',
        attribute: 'data',
        origin: 'https://tudominio.cl',
        status: 'WARN',
        subject: 'object',
        exemption: 'ALLOWED_ELEMENT',
        selector: 'object',
      },
    ]);
  });

  it('allows manifest/local origins on frames and classifies external forms', () => {
    const allowed = project('<iframe src="https://frames.example/embed"></iframe>', {
      allowedExternalOrigins: ['https://frames.example'],
    });
    expect(allowed.findings).toEqual([]);

    const local = project('<iframe src="https://frames.example/embed"></iframe>', {
      localAllowedExternalOrigins: ['https://frames.example'],
    });
    expect(local.findings).toEqual([
      {
        code: 'HTML_EXTERNAL_FRAME',
        attribute: 'src',
        origin: 'https://frames.example',
        status: 'WARN',
        subject: 'iframe',
        exemption: 'LOCAL_EXTERNAL_ORIGIN',
      },
    ]);

    const externalForm = project('<form action="https://pay.example/collect"></form>', {
      localAllowedExternalOrigins: ['https://pay.example'],
    });
    expect(externalForm.findings).toEqual([
      {
        code: 'HTML_EXTERNAL_FORM',
        attribute: 'action',
        origin: 'https://pay.example',
        status: 'WARN',
        subject: 'form',
        exemption: 'LOCAL_EXTERNAL_ORIGIN',
      },
    ]);
  });

  // 8. allowedElements: exime reglas de rechazo a WARN, no afecta proyección
  //    ni inlineScripts, y los selectores inválidos fallan con CONFIG_SCHEMA.
  it('exempts deny findings through simple allowedElements selectors', () => {
    const html = `
      <iframe id="video" class="embed main" data-allow="yes" src="https://evil.example/frame"></iframe>
      <button id="cta" class="btn primary" data-kind="cta" onclick="go()">Go</button>
      <svg><script>svg()</script></svg>
    `;
    const result = project(html, {
      allowedElements: [
        'iframe#video.embed[data-allow="yes"]',
        'button.btn.primary[data-kind=cta]',
        'script',
      ],
    });

    expect(result.findings).toEqual([
      {
        code: 'HTML_EXTERNAL_FRAME',
        attribute: 'src',
        origin: 'https://evil.example',
        status: 'WARN',
        subject: 'iframe#video.embed.main',
        exemption: 'ALLOWED_ELEMENT',
        selector: 'iframe#video.embed[data-allow="yes"]',
      },
      {
        code: 'HTML_INLINE_HANDLER',
        attribute: 'onclick',
        status: 'WARN',
        subject: 'button#cta.btn.primary',
        exemption: 'ALLOWED_ELEMENT',
        selector: 'button.btn.primary[data-kind=cta]',
      },
      {
        code: 'HTML_SVG_SCRIPT',
        status: 'WARN',
        subject: 'script',
        exemption: 'ALLOWED_ELEMENT',
        selector: 'script',
      },
    ]);
  });

  it('does not let allowedElements change projection or inlineScripts', () => {
    const html = `
      <iframe src="https://evil.example/frame"></iframe>
      <script src="/assets/app.js"></script>
      <script>boot()</script>
    `;
    const base = project(html);
    const exempt = project(html, { allowedElements: ['iframe'] });

    expect(base.findings[0].status).toBe('FAIL');
    expect(exempt.findings[0]).toMatchObject({
      code: 'HTML_EXTERNAL_FRAME',
      status: 'WARN',
      exemption: 'ALLOWED_ELEMENT',
      selector: 'iframe',
    });
    expect(exempt.projection).toEqual(base.projection);
    expect(exempt.inlineScripts).toEqual(base.inlineScripts);
    expect(exempt.htmlProjection).toBe(base.htmlProjection);
  });

  it('rejects malformed allowedElements selectors with CONFIG_SCHEMA', () => {
    const invalid = [
      '',
      'div span',
      'div > span',
      'a,b',
      'div:not(.x)',
      'div:has(.x)',
      '[onclick',
      '[=x]',
      '[a=b',
      '[]',
      '*',
      '.',
      '#',
      'div\\span',
      null,
      123,
    ];

    for (const selector of invalid) {
      expectRebisError(
        () => project('<div></div>', { allowedElements: [selector] }),
        'CONFIG_SCHEMA',
      );
    }
  });

  // 9. <template>, comentarios, data-cf-* y anidamiento.
  it('walks template content and ignores comments and data-cf-* attributes', () => {
    const html = `
      <!-- <script src="/commented.js"></script> <meta http-equiv="refresh" content="0"> -->
      <div data-cf-beacon='{"token":"x"}' data-cf-email="hidden" title="javascript:alert(1)"></div>
      <template>
        <base href="https://evil.example/">
        <template><script>nested()</script></template>
        <script src="/hidden.js"></script>
        <img src="/x.png" onerror="x()">
      </template>
    `;
    const result = project(html);

    expect(result.projection).toEqual([
      {
        tag: 'script',
        url: '/hidden.js',
        integrity: null,
        crossorigin: null,
        type: null,
        rel: null,
      },
    ]);
    expect(result.inlineScripts).toEqual([sha384Sri('nested()')]);
    expect(result.findings).toEqual([
      { code: 'HTML_BASE', status: 'FAIL', subject: 'base' },
      { code: 'HTML_INLINE_HANDLER', attribute: 'onerror', status: 'FAIL', subject: 'img' },
    ]);
  });

  // 10. Decodificación de bytes: BOM, meta charset, ArrayBufferView y errores.
  it('decodes string, binary, BOM and meta charset inputs consistently', () => {
    const text = '<script>const x = "ñ";</script>';
    const utf8 = new TextEncoder().encode(text);
    const expected = project(text);

    expect(project(utf8)).toEqual(expected);
    expect(project(utf8.buffer)).toEqual(expected);
    expect(project(new DataView(utf8.buffer, utf8.byteOffset, utf8.byteLength))).toEqual(expected);
    expect(project(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), utf8]))).toEqual(expected);

    const leBody = Buffer.from(text, 'utf16le');
    const le = Buffer.concat([Buffer.from([0xff, 0xfe]), leBody]);
    expect(project(le)).toEqual(expected);

    const beBody = Buffer.alloc(leBody.length);
    for (let i = 0; i < leBody.length; i += 2) {
      beBody[i] = leBody[i + 1];
      beBody[i + 1] = leBody[i];
    }
    const be = Buffer.concat([Buffer.from([0xfe, 0xff]), beBody]);
    expect(project(be)).toEqual(expected);

    const scriptBytes = (prefix) =>
      Buffer.concat([
        Buffer.from(`${prefix}<script>const x = "`, 'ascii'),
        Buffer.from([0xf1]),
        Buffer.from('";</script>', 'ascii'),
      ]);

    const metaCharset = project(scriptBytes('<meta charset="iso-8859-1">'));
    expect(metaCharset.inlineScripts).toEqual([sha384Sri('const x = "ñ";')]);

    const httpEquiv = project(
      scriptBytes('<meta http-equiv="content-type" content="text/html; charset=iso-8859-1">'),
    );
    expect(httpEquiv.inlineScripts).toEqual([sha384Sri('const x = "ñ";')]);
  });

  it('ignores fake meta charset declarations in comments and rawtext elements', () => {
    // Si el primer `<meta>` falso estuviera en un comentario o en el texto de un
    // `<script>`, decodificar como iso-8859-1 produciría un hash distinto al del
    // navegador (que ignora ambos y usa el `<meta charset="utf-8">` real).
    const fakeInComment = Buffer.concat([
      Buffer.from(
        '<!-- <meta charset="iso-8859-1"> --><meta charset="utf-8"><script>const x = "',
        'ascii',
      ),
      Buffer.from('ñ', 'utf8'),
      Buffer.from('";</script>', 'ascii'),
    ]);
    expect(project(fakeInComment).inlineScripts).toEqual([sha384Sri('const x = "ñ";')]);

    const fakeInScript = Buffer.concat([
      Buffer.from(
        '<script>var s = "<meta charset=iso-8859-1>";</script><meta charset="utf-8"><script>const x = "',
        'ascii',
      ),
      Buffer.from('ñ', 'utf8'),
      Buffer.from('";</script>', 'ascii'),
    ]);
    expect(project(fakeInScript).inlineScripts).toEqual(
      [sha384Sri('var s = "<meta charset=iso-8859-1>";'), sha384Sri('const x = "ñ";')].sort(),
    );

    const quotedGt = Buffer.concat([
      Buffer.from(
        '<meta http-equiv="content-type" content="text/html; charset=iso-8859-1" data-note="a>b"><script>const x = "',
        'ascii',
      ),
      Buffer.from([0xf1]),
      Buffer.from('";</script>', 'ascii'),
    ]);
    expect(project(quotedGt).inlineScripts).toEqual([sha384Sri('const x = "ñ";')]);
  });

  it('rejects undecodable inputs with HTML_UNDECODABLE', () => {
    const invalidUtf8 = new TextEncoder().encode('<script>');
    const bad = new Uint8Array([...invalidUtf8, 0xff, ...new TextEncoder().encode('</script>')]);
    expectRebisError(() => project(bad), 'HTML_UNDECODABLE');
    expectRebisError(
      () => project(Buffer.from('<meta charset="not-a-real-charset"><p>x</p>')),
      'HTML_UNDECODABLE',
    );
    expectRebisError(() => project(null), 'HTML_UNDECODABLE');
    expectRebisError(() => project(123), 'HTML_UNDECODABLE');
    expectRebisError(() => project({}), 'HTML_UNDECODABLE');
    expectRebisError(() => project('<p>nul\u0000</p>'), 'HTML_UNDECODABLE');

    // UTF-16 sin BOM no debe decodificarse como UTF-8 con NULs incorporados:
    // eso produciría un árbol vacío y el hash de una página sin scripts.
    const utf16leNoBom = Buffer.from('<script src="/app.js"></script>', 'utf16le');
    expectRebisError(() => project(utf16leNoBom), 'HTML_UNDECODABLE');
    const utf16beNoBom = Buffer.alloc(utf16leNoBom.length);
    for (let i = 0; i < utf16leNoBom.length; i += 2) {
      utf16beNoBom[i] = utf16leNoBom[i + 1];
      utf16beNoBom[i + 1] = utf16leNoBom[i];
    }
    expectRebisError(() => project(utf16beNoBom), 'HTML_UNDECODABLE');

    const detached = new ArrayBuffer(8);
    structuredClone(detached, { transfer: [detached] });
    expectRebisError(() => project(detached), 'HTML_UNDECODABLE');
  });

  // 11. <noscript> con scripting habilitado (parse5 default) y links no ejecutables.
  it('parses noscript content as raw text like a browser with scripting enabled', () => {
    const html = `
      <head>
        <noscript>
          <link rel="stylesheet" href="/hidden.css">
          <meta http-equiv="refresh" content="0;url=https://evil.example/">
        </noscript>
      </head>
      <body>
        <noscript>
          <img src="/x.png" onerror="exploit()">
          <script>hidden()</script>
          <iframe src="https://evil.example/"></iframe>
        </noscript>
        <script src="/app.js"></script>
      </body>
    `;
    const result = project(html);

    expect(result.projection.map((entry) => entry.url)).toEqual(['/app.js']);
    expect(result.inlineScripts).toEqual([]);
    expect(result.externalResources).toEqual([]);
    expect(result.findings).toEqual([]);
  });

  it('does not project or classify non-executable link rels as external resources', () => {
    const result = project(`
      <link rel="preconnect" href="https://evil.example">
      <link rel="dns-prefetch" href="https://evil.example">
      <link rel="prefetch" href="https://evil.example/a.js">
      <link rel="icon" href="https://evil.example/favicon.ico">
    `);

    expect(result.projection).toEqual([]);
    expect(result.externalResources).toEqual([]);
    expect(result.findings).toEqual([]);
  });

  it('validates domain and policy option shapes', () => {
    expectRebisError(
      () => projectHtml('<p>x</p>', { domain: 'https://tudominio.cl' }),
      'INVALID_DOMAIN',
    );
    expectRebisError(
      () => project('<p>x</p>', { allowedExternalOrigins: 'https://cdn.example.com' }),
      'CONFIG_SCHEMA',
    );
    expectRebisError(
      () => project('<p>x</p>', { localAllowedExternalOrigins: null }),
      'CONFIG_SCHEMA',
    );
    expectRebisError(() => project('<p>x</p>', { allowedElements: 'iframe' }), 'CONFIG_SCHEMA');
  });
});
