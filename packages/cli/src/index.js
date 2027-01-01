#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { buildSite } from './build.js';

const usage = `Uso: rebis build <dist> [--config <ruta>] [--version <versión>] [--built-at <ISO>]
                   [--force] [--allow-dirty] [--include-media]
                   [--no-cors] [--immutable-assets] [--enforce] [--allow-inline-styles]`;

async function main(args) {
  if (args.length === 1 && args[0] === '--help') {
    console.log(usage);
    return 0;
  }

  let parsed;
  try {
    parsed = parseArgs({
      args,
      allowPositionals: true,
      options: {
        config: { type: 'string' },
        version: { type: 'string' },
        'built-at': { type: 'string' },
        force: { type: 'boolean' },
        'allow-dirty': { type: 'boolean' },
        'include-media': { type: 'boolean' },
        'no-cors': { type: 'boolean' },
        'immutable-assets': { type: 'boolean' },
        enforce: { type: 'boolean' },
        'allow-inline-styles': { type: 'boolean' },
        help: { type: 'boolean' },
      },
    });
  } catch (error) {
    console.error(error.message, `\n${usage}`);
    return 64;
  }

  const {
    positionals: [command, directory, ...extra],
    values,
  } = parsed;
  if (command === 'build' && values.help) {
    console.log(usage);
    return 0;
  }
  if (command !== 'build' || !directory || extra.length) {
    console.error(usage);
    return 64;
  }

  try {
    const { dist, hash, assetCount } = await buildSite(directory, values);
    console.log(`Generado en ${dist}: ${assetCount} assets; manifestHash ${hash}`);
    return 0;
  } catch (error) {
    console.error(`${error.code ?? 'BUILD_ERROR'}: ${error.message}`);
    return error.code === 'CONFIG_SCHEMA' ? 65 : 70;
  }
}

process.exitCode = await main(process.argv.slice(2));
