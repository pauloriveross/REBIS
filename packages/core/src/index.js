// Punto de entrada público de @rebis/core. Los módulos internos viven en
// archivos separados por responsabilidad; acá solo se declara la API pública
// con re-exportaciones explícitas para que sea fácil de auditar.
export { RebisError } from './errors.js';
export { normalizeDomain } from './domain.js';
export { canonicalizeJson } from './jcs.js';
export { sha384Sri, isValidSri } from './sri.js';
export { canonicalizeManifest, manifestHash } from './manifest.js';
export { encodeProjectIdPreimage, projectId } from './project-id.js';
export { injectHtmlSri, projectHtml } from './html-projection.js';
export { dnsTxtName, parseDnsTxt, parseDnsTxtRecords, validateDnsTxt } from './dns-txt.js';
