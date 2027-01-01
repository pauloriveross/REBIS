import { execFile } from 'node:child_process';
import { copyFile, lstat, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { promisify } from 'node:util';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import {
  canonicalizeJson,
  canonicalizeManifest,
  injectHtmlSri,
  manifestHash,
  projectHtml,
  RebisError,
  sha384Sri,
} from '@rebis/core';
import configSchema from '../../../spec/schemas/config.schema.json' with { type: 'json' };
import manifestSchema from '../../../spec/schemas/manifest.schema.json' with { type: 'json' };

const git = promisify(execFile);
const schemaValidator = new Ajv2020({ allErrors: true });
addFormats(schemaValidator);
const validateConfig = schemaValidator.compile(configSchema);
const validateManifest = schemaValidator.compile(manifestSchema);

const assetExtensions = new Set(['.js', '.mjs', '.css', '.wasm', '.webmanifest']);
const mediaExtensions = new Set([
  '.avif',
  '.gif',
  '.ico',
  '.jpeg',
  '.jpg',
  '.png',
  '.svg',
  '.webp',
  '.otf',
  '.ttf',
  '.woff',
  '.woff2',
]);

async function readConfig(path) {
  let config;
  try {
    config = JSON.parse(await readFile(path, 'utf8'));
  } catch {
    throw new RebisError('CONFIG_SCHEMA', `No se pudo leer un JSON válido en ${path}`);
  }
  if (!validateConfig(config)) {
    throw new RebisError('CONFIG_SCHEMA', schemaValidator.errorsText(validateConfig.errors));
  }
  if (![8453, 84532].includes(config.chainId)) {
    throw new RebisError('CONFIG_SCHEMA', 'chainId debe ser 8453 o 84532');
  }
  return config;
}

async function getVersion(options) {
  if (options.version !== undefined) return options.version;
  try {
    const { stdout: revision } = await git('git', ['rev-parse', '--short=12', 'HEAD']);
    const { stdout: changes } = await git('git', ['status', '--porcelain']);
    if (!changes) return revision.trim();
    if (options['allow-dirty']) return `${revision.trim()}-dirty`;
  } catch {
    if (options['allow-dirty']) return 'local-dirty';
  }
  throw new RebisError('VERSION_UNAVAILABLE', 'Indica --version o usa --allow-dirty');
}

async function collectAssets(dist, includeMedia, limits) {
  const { maxAssets = 500, maxAssetBytes = 20 * 1024 ** 2, maxTotalBytes = 2 * 1024 ** 3 } = limits;
  const assets = {};
  let count = 0;
  let total = 0;

  async function scan(directory, urlPath) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.name === '.rebis-build' || entry.name === '_worker.js') continue;
      const path = join(directory, entry.name);
      const segment = encodeURI(entry.name).replaceAll('#', '%23').replaceAll('?', '%3F');
      const assetPath = `${urlPath}/${segment}`;
      if (entry.isDirectory()) {
        await scan(path, assetPath);
        continue;
      }
      const extension = extname(entry.name).toLowerCase();
      if (!assetExtensions.has(extension) && !(includeMedia && mediaExtensions.has(extension))) {
        continue;
      }
      if (!entry.isFile()) {
        throw new RebisError('INVALID_ASSET', `No es un archivo regular: ${assetPath}`);
      }
      const { size } = await lstat(path);
      count += 1;
      total += size;
      if (count > maxAssets || size > maxAssetBytes || total > maxTotalBytes) {
        throw new RebisError('LIMIT_EXCEEDED', `Límite de assets excedido: ${assetPath}`);
      }
      assets[assetPath] = sha384Sri(await readFile(path));
    }
  }

  await scan(dist, '');
  return assets;
}

function makeHeaders(manifest, csp, options) {
  const enforce = options.enforce || csp.mode === 'enforce';
  const header = enforce ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only';
  const policy = new Map([
    ['default-src', ["'self'"]],
    [
      'script-src',
      [
        "'self'",
        ...manifest.inlineScripts.map((hash) => `'${hash}'`),
        ...manifest.allowedExternalOrigins,
      ],
    ],
    [
      'style-src',
      options['allow-inline-styles'] || csp.allowInlineStyles
        ? ["'self'", "'unsafe-inline'"]
        : ["'self'"],
    ],
    ['connect-src', ["'self'"]],
    ['img-src', ["'self'", 'data:']],
    ['font-src', ["'self'"]],
    ['worker-src', ["'self'"]],
    ['base-uri', ["'none'"]],
    ['object-src', ["'none'"]],
    ['frame-ancestors', ["'none'"]],
    ['form-action', ["'self'"]],
  ]);
  for (const [directive, sources] of Object.entries(csp.directives ?? {})) {
    if (sources.some((source) => !/^[\x21-\x7e]+$/.test(source) || /[;,]/.test(source))) {
      throw new RebisError('CONFIG_SCHEMA', `Valor inválido en csp.directives.${directive}`);
    }
    policy.set(directive, [...(policy.get(directive) ?? []), ...sources]);
  }

  const cspValue = [...policy]
    .map(([name, sources]) => [name, ...new Set(sources)].join(' '))
    .join('; ');
  const nosniff = '  X-Content-Type-Options: nosniff';
  const noCache = '  Cache-Control: no-cache';
  const cors = options['no-cors'] ? [] : ['  Access-Control-Allow-Origin: *'];
  const cache = options['immutable-assets'] ? 'public, max-age=31536000, immutable' : 'no-cache';
  return [
    '/sri-manifest.json',
    noCache,
    '  Content-Type: application/json; charset=utf-8',
    '',
    '/index.html',
    noCache,
    '',
    '/',
    noCache,
    '',
    '/*',
    ...cors,
    `  ${header}: ${cspValue}`,
    nosniff,
    '',
    ...Object.keys(manifest.assets)
      .sort()
      .flatMap((path) => [path, `  Cache-Control: ${cache}`, '']),
  ].join('\n');
}

async function fileExists(path) {
  const info = await lstat(path, { throwIfNoEntry: false }).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (info && !info.isFile())
    throw new RebisError('INVALID_ASSET', `No es un archivo regular: ${path}`);
  return Boolean(info);
}

async function publishArtifacts(dist, staging, artifacts) {
  const backups = new Set();
  for (const [name, content] of artifacts) {
    if (await fileExists(join(dist, name))) {
      await copyFile(join(dist, name), join(staging, `${name}.old`));
      backups.add(name);
    }
    await writeFile(join(staging, name), content);
  }

  const published = [];
  try {
    for (const [name] of artifacts) {
      await rename(join(staging, name), join(dist, name));
      published.push(name);
    }
  } catch (error) {
    for (const name of published.reverse()) {
      if (backups.has(name)) await rename(join(staging, `${name}.old`), join(dist, name));
      else await rm(join(dist, name));
    }
    throw error;
  }
}

export async function buildSite(directory, options) {
  const config = await readConfig(options.config ?? 'integrity.config.json');
  const dist = resolve(directory);
  const manifestName = 'sri-manifest.json';
  const staging = join(dist, '.rebis-build');
  await mkdir(staging);
  try {
    if ((await fileExists(join(dist, manifestName))) && !options.force) {
      throw new RebisError(
        'ALREADY_BUILT',
        'El manifiesto ya existe; usa --force para regenerarlo',
      );
    }
    const version = await getVersion(options);
    const builtAt = options['built-at'] ?? new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
    if (Date.parse(builtAt) > Date.now()) {
      throw new RebisError('BUILT_AT_IN_FUTURE', 'builtAt no puede estar en el futuro');
    }
    const {
      domain,
      registry,
      chainId,
      allowedExternalOrigins = [],
      csp = {},
      limits = {},
    } = config;
    const assets = await collectAssets(
      dist,
      options['include-media'] || config.includeMedia,
      limits,
    );
    const htmlPath = join(dist, 'index.html');
    if (!(await fileExists(htmlPath))) {
      throw new RebisError('ASSET_NOT_FOUND', 'Falta index.html en el directorio de build');
    }
    const html = injectHtmlSri(await readFile(htmlPath), { domain, assets });
    const { htmlProjection, inlineScripts, findings } = projectHtml(Buffer.from(html), {
      domain,
      allowedExternalOrigins,
      allowedElements: config.allowedElements,
    });
    const failure = findings.find(({ status }) => status === 'FAIL');
    if (failure) throw new RebisError(failure.code, `No se pudo proyectar ${failure.subject}`);

    const manifest = canonicalizeManifest({
      schema: 2,
      domain,
      registry,
      chainId,
      version,
      builtAt,
      assets,
      htmlProjection,
      inlineScripts,
      allowedExternalOrigins,
    });
    if (!validateManifest(manifest)) {
      throw new RebisError('INVALID_MANIFEST', schemaValidator.errorsText(validateManifest.errors));
    }
    const json = `${canonicalizeJson(manifest)}\n`;
    if (Buffer.byteLength(json) > (limits.maxManifestBytes ?? 2 * 1024 ** 2)) {
      throw new RebisError('LIMIT_EXCEEDED', 'El manifiesto excede su tamaño máximo');
    }
    const headers = makeHeaders(manifest, csp, options);
    const hash = manifestHash(manifest);
    await publishArtifacts(dist, staging, [
      ['index.html', html],
      ['_headers', headers],
      [manifestName, json],
    ]);
    return { dist, hash, assetCount: Object.keys(assets).length };
  } finally {
    await rm(staging, { recursive: true, force: true });
  }
}
