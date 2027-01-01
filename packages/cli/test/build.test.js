import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { projectHtml } from '@rebis/core';
import { buildSite } from '../src/build.js';

const html = `<!doctype html>
<meta charset="utf-8">
<link rel="stylesheet" href="/style.css">
<script src="/app.js" integrity="old" crossorigin></script>
<script>console.log("inline")</script>
<template><script src="/app.js"></script></template>
`;

describe('rebis build', () => {
  let root;
  let dist;
  let options;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'rebis-cli-'));
    dist = join(root, 'dist');
    options = {
      config: join(root, 'integrity.config.json'),
      version: 'test',
      'built-at': '2026-01-01T00:00:00Z',
    };
    await mkdir(dist);
    await writeFile(
      options.config,
      JSON.stringify({
        schema: 1,
        domain: 'localhost',
        chainId: 84532,
        registry: `0x${'1'.repeat(40)}`,
        rpc: { urls: ['https://rpc.example'] },
        dns: { resolvers: [{ name: 'demo', url: 'https://dns.example' }] },
      }),
    );
    await writeFile(join(dist, 'index.html'), html);
    await writeFile(join(dist, 'app.js'), 'console.log("app")');
    await writeFile(join(dist, 'style.css'), 'body { color: red }');
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('genera los tres artefactos y reproduce sus bytes con los mismos metadatos', async () => {
    const names = ['index.html', '_headers', 'sri-manifest.json'];
    const readOutputs = () => Promise.all(names.map((name) => readFile(join(dist, name), 'utf8')));
    const first = await buildSite(dist, options);
    const [output, headers, json] = await readOutputs();
    const manifest = JSON.parse(json);
    const digest = createHash('sha384').update('console.log("app")').digest('base64');

    expect(first.assetCount).toBe(2);
    expect(manifest.assets['/app.js']).toBe(`sha384-${digest}`);
    expect(output).toContain(`src="/app.js" integrity="sha384-${digest}" crossorigin`);
    expect(output).toContain('<template><script src="/app.js"></script></template>');
    expect(manifest.htmlProjection).toBe(
      projectHtml(output, { domain: 'localhost' }).htmlProjection,
    );
    expect(manifest.inlineScripts).toHaveLength(1);
    expect(headers).toContain('Access-Control-Allow-Origin: *');
    expect(headers).toContain(`'${manifest.inlineScripts[0]}'`);
    await expect(buildSite(dist, options)).rejects.toMatchObject({ code: 'ALREADY_BUILT' });
    expect((await buildSite(dist, { ...options, force: true })).hash).toBe(first.hash);
    expect(await readOutputs()).toEqual([output, headers, json]);

    await writeFile(join(dist, 'app.js'), 'console.log("updated")');
    expect((await buildSite(dist, { ...options, force: true })).hash).not.toBe(first.hash);
    expect(JSON.parse((await readOutputs())[2]).assets['/app.js']).not.toBe(
      manifest.assets['/app.js'],
    );
  });

  it('conserva los archivos si falta un recurso del HTML', async () => {
    await rm(join(dist, 'app.js'));
    await expect(buildSite(dist, options)).rejects.toMatchObject({ code: 'ASSET_NOT_FOUND' });
    expect(await readFile(join(dist, 'index.html'), 'utf8')).toBe(html);
    await expect(readFile(join(dist, '_headers'))).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(readFile(join(dist, 'sri-manifest.json'))).rejects.toMatchObject({
      code: 'ENOENT',
    });
  });
});
