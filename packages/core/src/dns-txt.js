import { utf8Bytes } from './bytes.js';
import { normalizeDomain } from './domain.js';
import { RebisError } from './errors.js';
import { projectId } from './project-id.js';

// Lista de claves admitidas por la gramática de spec/dns-txt.md §2. El orden
// también es el orden de comprobación de claves faltantes.
const TXT_KEYS = ['v', 'chain', 'registry', 'project'];
const TXT_KEY_SET = new Set(TXT_KEYS);

// Límite máximo del contenido concatenado de un registro TXT.
const MAX_TXT_BYTES = 512;

// Gramática estricta de cada valor:
// - `chain`: 0 o un entero decimal sin ceros iniciales ni signo.
// - `registry` y `project`: `0x` + cantidad exacta de hex (40 y 64 nibbles).
// - `v`: se valida aparte para devolver `TXT_UNSUPPORTED_VERSION` si no es 1.
const CHAIN_RE = /^(?:0|[1-9][0-9]*)$/;
const REGISTRY_RE = /^0x[0-9a-f]{40}$/i;
const PROJECT_RE = /^0x[0-9a-f]{64}$/i;

// Nombre DNS exacto donde se publica el `projectId` de un dominio.
// `normalizeDomain` ya rechaza wildcards, esquemas, puertos y rutas, y
// convierte IDN a Punycode en minúsculas.
export function dnsTxtName(domain) {
  return `_webintegrity.${normalizeDomain(domain)}`;
}

// Convierte la entrada de un registro TXT en un único string listo para
// parsear. Acepta:
// - un string (contenido ya concatenado);
// - un arreglo de strings (character-strings DNS del mismo RR, que se
//   concatenan en orden y sin separador, como exige spec/dns-txt.md §3).
// Cualquier otra forma se rechaza como formato inválido.
function joinTxtInput(input) {
  if (typeof input === 'string') return input;

  if (Array.isArray(input)) {
    let joined = '';
    for (let index = 0; index < input.length; index += 1) {
      const part = input[index];
      if (typeof part !== 'string') {
        throw new RebisError('TXT_INVALID_FORMAT', 'TXT character-strings must be strings');
      }
      joined += part;
    }
    return joined;
  }

  throw new RebisError('TXT_INVALID_FORMAT', 'TXT record must be a string or an array of strings');
}

// Verifica longitud y codificación antes de parsear:
// - el límite de 512 bytes se mide sobre el contenido ya concatenado;
// - solo se aceptan bytes ASCII imprimibles (0x20..0x7e). Controles, saltos
//   de línea, tabuladores y cualquier byte no ASCII invalidan el registro.
function assertTxtCharacters(content) {
  if (utf8Bytes(content).length > MAX_TXT_BYTES) {
    throw new RebisError('TXT_TOO_LONG', 'TXT record exceeds 512 bytes');
  }

  for (let index = 0; index < content.length; index += 1) {
    const code = content.charCodeAt(index);
    if (code < 0x20 || code > 0x7e) {
      throw new RebisError('TXT_NON_ASCII', 'TXT record contains non-printable or non-ASCII bytes');
    }
  }
}

// Parsea el contenido de UN registro TXT `_webintegrity` y devuelve el objeto
// canónico `{ v, chain, registry, project }`.
//
// Reglas de spec/dns-txt.md §2:
// - pares `key=value` separados por `;`, con `;` final opcional;
// - espacios (OWS) solo alrededor de `;` y `=`, nunca dentro de clave/valor;
// - claves sin distinguir mayúsculas y en cualquier orden;
// - cada clave exactamente una vez, sin claves desconocidas;
// - valores hex normalizados a minúsculas.
//
// Lanza `RebisError` con códigos `TXT_*` estables. `TXT_INVALID_FORMAT` cubre
// errores estructurales (par sin `=`, valores vacíos, enteros/hex malformados,
// comillas literales, entrada no textual), que no tienen un código más
// específico en el spec.
export function parseDnsTxt(input) {
  const content = joinTxtInput(input);
  assertTxtCharacters(content);

  // Se recortan solo espacios exteriores (0x20); el resto de los controles ya
  // fue rechazado. Así se tolera OWS alrededor del registro completo.
  let record = content.trim();
  if (record === '') {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT record is empty');
  }

  // Un único `;` final es opcional; los `;` intermedios separan pares.
  if (record.endsWith(';')) record = record.slice(0, -1);
  if (record === '') {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT record has no pairs');
  }

  const values = new Map();

  for (const rawSegment of record.split(';')) {
    const segment = rawSegment.trim();
    if (segment === '') {
      throw new RebisError('TXT_INVALID_FORMAT', 'TXT record has an empty pair');
    }

    const equal = segment.indexOf('=');
    if (equal === -1) {
      throw new RebisError('TXT_INVALID_FORMAT', 'TXT pair is missing "="');
    }

    const rawKey = segment.slice(0, equal).trim();
    const value = segment.slice(equal + 1).trim();
    if (rawKey === '' || value === '') {
      throw new RebisError('TXT_INVALID_FORMAT', 'TXT pair has an empty key or value');
    }

    // Los espacios solo valen alrededor de `;` y `=`; dentro de un valor o
    // clave son un error de formato. Las comillas literales tampoco se
    // aceptan: las comillas de DNS ya se decodificaron antes de llegar acá.
    if (/\s/.test(rawKey) || value.includes(' ') || /["']/.test(value)) {
      throw new RebisError('TXT_INVALID_FORMAT', 'TXT key or value contains invalid characters');
    }

    const key = rawKey.toLowerCase();
    if (!TXT_KEY_SET.has(key)) {
      throw new RebisError('TXT_UNKNOWN_KEY', `unknown TXT key: ${rawKey}`);
    }
    if (values.has(key)) {
      throw new RebisError('TXT_DUPLICATE_KEY', `duplicate TXT key: ${key}`);
    }
    values.set(key, value);
  }

  for (const key of TXT_KEYS) {
    if (!values.has(key)) {
      throw new RebisError('TXT_MISSING_KEY', `missing TXT key: ${key}`);
    }
  }

  // `v` es obligatorio y exactamente `1`; cualquier otro valor es una versión
  // no soportada, nunca una señal para ignorar el registro.
  if (values.get('v') !== '1') {
    throw new RebisError('TXT_UNSUPPORTED_VERSION', 'TXT version must be 1');
  }

  const chainRaw = values.get('chain');
  if (!CHAIN_RE.test(chainRaw)) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT chain must be a non-negative integer');
  }
  const chain = Number(chainRaw);
  // Evita perder precisión al convertir cadenas decimales enormes a Number.
  if (!Number.isSafeInteger(chain)) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT chain is outside the safe integer range');
  }

  const registryRaw = values.get('registry');
  if (!REGISTRY_RE.test(registryRaw)) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT registry must be a 20-byte 0x address');
  }

  const projectRaw = values.get('project');
  if (!PROJECT_RE.test(projectRaw)) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT project must be a 32-byte 0x hash');
  }

  // La forma canónica usa claves en minúsculas y hex en minúsculas.
  return {
    v: 1,
    chain,
    registry: registryRaw.toLowerCase(),
    project: projectRaw.toLowerCase(),
  };
}

// Compara dos objetos canónicos ya parseados. Devuelve `true` solo si todos
// los campos relevantes son iguales; el orden de claves no importa.
function sameCanonicalRecord(left, right) {
  return (
    left.v === right.v &&
    left.chain === right.chain &&
    left.registry === right.registry &&
    left.project === right.project
  );
}

// Selecciona y valida el conjunto de RRs TXT de `_webintegrity.<dominio>` según
// spec/dns-txt.md §3:
// - `records` es un arreglo de RRs TXT; cada RR es un string o un arreglo de
//   character-strings (mismo formato que `parseDnsTxt`);
// - `{ cname: true }` representa que la consulta encontró un CNAME en el
//   nombre: se rechaza siempre con `TXT_CNAME_DELEGATION`;
// - sin RRs TXT: `NO_TXT` (no es un error de red);
// - varios RRs iguales: se acepta uno;
// - varios RRs con objetos canónicos distintos: `TXT_AMBIGUOUS`;
// - un RR ajeno al protocolo en el mismo nombre (verificación de dominio, SPF,
//   etc.) invalida el conjunto con el error del parser (fail-closed): no se
//   filtra ni se ignora aunque haya un RR de REBIS válido.
export function parseDnsTxtRecords(records, options = {}) {
  if (!Array.isArray(records)) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT records must be an array');
  }

  const hasCname = options?.cname === true;
  if (hasCname) {
    throw new RebisError('TXT_CNAME_DELEGATION', 'CNAME is not allowed at the _webintegrity name');
  }

  if (records.length === 0) {
    throw new RebisError('NO_TXT', 'no TXT record was found');
  }

  let selected = null;
  for (let index = 0; index < records.length; index += 1) {
    const parsed = parseDnsTxt(records[index]);
    if (selected === null) {
      selected = parsed;
    } else if (!sameCanonicalRecord(selected, parsed)) {
      throw new RebisError('TXT_AMBIGUOUS', 'multiple TXT records resolve to different values');
    }
  }
  return selected;
}

// Verifica que `record` sea un objeto plano con la forma canónica que produce
// `parseDnsTxt` (`{ v: 1, chain, registry, project }`, hex en minúsculas).
// `validateDnsTxt` es una función pública: ante una entrada inválida debe
// lanzar `RebisError('TXT_INVALID_FORMAT')`, no un `TypeError` nativo.
function assertCanonicalTxtRecord(record) {
  if (record === null || typeof record !== 'object' || Array.isArray(record)) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT record must be a canonical object');
  }

  const proto = Object.getPrototypeOf(record);
  if (proto !== Object.prototype && proto !== null) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT record must be a plain object');
  }

  const isValid =
    record.v === 1 &&
    Number.isSafeInteger(record.chain) &&
    record.chain >= 0 &&
    typeof record.registry === 'string' &&
    REGISTRY_RE.test(record.registry) &&
    record.registry === record.registry.toLowerCase() &&
    typeof record.project === 'string' &&
    PROJECT_RE.test(record.project) &&
    record.project === record.project.toLowerCase();

  if (!isValid) {
    throw new RebisError('TXT_INVALID_FORMAT', 'TXT record does not have canonical fields');
  }
}

// Valida un objeto canónico `{ v, chain, registry, project }` contra los
// valores fijados en `integrity.config.json` (spec/dns-txt.md §5).
//
// `record` debe ser un objeto plano ya parseado por `parseDnsTxt`; si no lo es,
// lanza `RebisError('TXT_INVALID_FORMAT')` antes de leer sus campos.
//
// `expected` puede traer:
// - `chainId`: si está, debe coincidir con `record.chain`;
// - `registry`: si está, se compara sin distinguir mayúsculas;
// - `projectId`: si está, debe coincidir con `record.project`;
// - `adminOriginal` (y el `domain` de la config): si está, se deriva
//   `keccak256(abi.encode(domain, adminOriginal))` y debe coincidir con
//   `record.project` (chequeo opcional `PROJECT_ID`). `adminOriginal`
//   requiere `expected.domain`; si falta, `projectId` lanza `INVALID_DOMAIN`.
//
// Devuelve un arreglo de hallazgos con `{ code, status: 'FAIL', expected, actual }`.
// Vacío significa que el registro es coherente con toda la configuración
// presente. Cada hallazgo usa los códigos de spec/dns-txt.md §5.
export function validateDnsTxt(record, expected = {}) {
  assertCanonicalTxtRecord(record);

  const config = expected ?? {};
  const findings = [];

  if (config.chainId !== undefined && record.chain !== config.chainId) {
    findings.push({
      code: 'CHAIN_MISMATCH',
      status: 'FAIL',
      expected: config.chainId,
      actual: record.chain,
    });
  }

  if (config.registry !== undefined) {
    const expectedRegistry = String(config.registry).toLowerCase();
    if (record.registry !== expectedRegistry) {
      findings.push({
        code: 'REGISTRY_MISMATCH',
        status: 'FAIL',
        expected: expectedRegistry,
        actual: record.registry,
      });
    }
  }

  if (config.projectId !== undefined) {
    const expectedProject = String(config.projectId).toLowerCase();
    if (record.project !== expectedProject) {
      findings.push({
        code: 'PROJECT_MISMATCH',
        status: 'FAIL',
        expected: expectedProject,
        actual: record.project,
      });
    }
  }

  if (config.adminOriginal !== undefined) {
    // `adminOriginal` requiere `expected.domain`. `projectId` normaliza el
    // dominio y valida la dirección; si alguno falta o está mal formado, el
    // error de dominio/dirección se propaga.
    const derived = projectId(config.domain, config.adminOriginal);
    if (record.project !== derived) {
      findings.push({
        code: 'PROJECT_ID',
        status: 'FAIL',
        expected: derived,
        actual: record.project,
      });
    }
  }

  return findings;
}
