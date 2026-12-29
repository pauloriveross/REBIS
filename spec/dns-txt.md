# Registro TXT `_webintegrity`

Destino en el repo: `spec/dns-txt.md` · Versión 0.1 (borrador para revisar antes de la semana 2)

Define el nombre, la gramática, la resolución y las reglas de comparación del registro DNS que publica el `projectId`. Es la única fuente que relaciona un dominio con un proyecto del contrato.

## 1. Nombre y tipo

- Nombre: `_webintegrity.<dominio>`.
- Tipo: `TXT`.
- `<dominio>` es el **host canónico normalizado** según `manifest-v2.md` §2: minúsculas, IDNA/punycode, sin punto final, sin puerto, esquema ni ruta.
- El dominio que se consulta es el mismo que se verifica. `www.tudominio.cl` y `tudominio.cl` son nombres distintos y pueden tener registros distintos.
- No se permiten comodines (`*`) en el nombre.
- El registro debe existir en el nombre exacto. Un CNAME en `_webintegrity.<dominio>` se rechaza (ver §3).

## 2. Gramática

El contenido del registro, después de concatenar sus *character-strings* y decodificar los escapes de DNS, se parsea con esta gramática:

```abnf
txt-record = pair *( ";" pair ) [ ";" ]
pair       = key "=" value
key        = "v" / "chain" / "registry" / "project"
value      = 1*( %x21-7E )          ; ASCII imprimible, sin espacios
v          = "1"
chain      = "0" / ( %x31-39 *DIGIT )
registry   = "0x" 40HEXDIG
project    = "0x" 64HEXDIG
HEXDIG     = DIGIT / "a"-"f" / "A"-"F"
```

Reglas de parseo:

1. Se permiten espacios (`OWS`) alrededor de `;` y de `=`, nunca dentro de una clave ni de un valor.
2. Las claves no distinguen mayúsculas: `V`, `Chain` y `PROJECT` son equivalentes a `v`, `chain` y `project`.
3. Los valores hexadecimales no distinguen mayúsculas; se normalizan a minúsculas.
4. El orden de los pares es irrelevante.
5. Un `;` final es opcional.
6. Cada clave aparece **exactamente una vez**. Una clave duplicada invalida el registro (`TXT_DUPLICATE_KEY`).
7. Una clave desconocida invalida el registro (`TXT_UNKNOWN_KEY`). No se ignoran claves: un typo debe fallar, no pasar desapercibido.
8. `v` es obligatorio y vale exactamente `1`. Un valor distinto produce `TXT_UNSUPPORTED_VERSION`.
9. `chain`, `registry` y `project` son obligatorios.
10. El contenido total, ya concatenado, no supera los 512 bytes. Un registro mayor produce `TXT_TOO_LONG`.
11. Solo se aceptan bytes ASCII imprimibles. Cualquier byte no ASCII o de control invalida el registro (`TXT_NON_ASCII`).
12. No se aceptan comillas literales dentro del valor; las comillas de DNS ya se decodificaron antes de parsear. El adaptador DoH debe desentrecomillar y resolver los escapes de presentación (§4.9) antes de llamar a `parseDnsTxt`; esta función rechaza las comillas literales.
13. Un par sin `=`, una clave o un valor vacío, espacios dentro de una clave o un valor, comillas literales, un `chain` que no cumpla la gramática (ceros iniciales, signo, decimales o fuera del rango entero seguro), o un `registry`/`project` con longitud o hexadecimal inválidos producen `TXT_INVALID_FORMAT`. Un `v` presente con un valor distinto de `1` produce `TXT_UNSUPPORTED_VERSION`.
14. Los errores de clave desconocida o duplicada se detectan al recorrer los pares, antes de comprobar las claves faltantes. Un typo como `proj` produce `TXT_UNKNOWN_KEY`, no `TXT_MISSING_KEY`.

Forma canónica (para comparar y para vectores):

```text
v=1;chain=8453;registry=0x1111111111111111111111111111111111111111;project=0x<64 hex>
```

La forma canónica no se exige en el DNS. Un registro con espacios, mayúsculas o pares en otro orden es válido si al parsearlo produce el mismo objeto canónico.

### Ejemplo

```text
_webintegrity.tudominio.cl. 300 IN TXT "v=1; chain=8453; registry=0x1111111111111111111111111111111111111111; project=0x2222222222222222222222222222222222222222222222222222222222222222"
```

## 3. Múltiples strings, múltiples registros y CNAME

- **Múltiples character-strings en un mismo RR:** se concatenan en orden, sin separador, antes de parsear. Es el mecanismo normal para registros largos.
- **Múltiples RR TXT en el mismo nombre:**
  - Si todos parsean al **mismo** objeto canónico, se acepta uno y se ignora el resto.
  - Si hay dos objetos canónicos distintos, el resultado es `TXT_AMBIGUOUS` (`FAIL`). La ambigüedad puede ser un error de configuración o un intento de confundir resolutores.
  - **RR TXT ajenos al protocolo:** `_webintegrity.<dominio>` es un nombre dedicado. Cualquier RR TXT que no cumpla la gramática de §2 (por ejemplo, una verificación de dominio o un SPF) invalida el conjunto con el error del parser que corresponda (`TXT_UNKNOWN_KEY`, `TXT_INVALID_FORMAT`, etc.), aunque coexista con un RR de REBIS válido. Es **fail-closed**: no se filtra ni se ignora. Esto es distinto del dominio raíz, donde SPF, DKIM y DMARC coexisten con otros TXT.
- **CNAME en `_webintegrity.<dominio>`:** se rechaza con `TXT_CNAME_DELEGATION` (`FAIL`). Un CNAME delega el control del registro a otro nombre, y el verificador no puede distinguir una delegación legítima de un secuestro. Si el proveedor DNS usa CNAME flattening, debe publicarse un TXT directo en el nombre.
- **Wildcard TXT (`*._webintegrity...`):** no se acepta.
- **Registro ausente:** `NO_TXT` (`FAIL`). No es `ERROR`: el dominio no está configurado o el registro fue retirado.

## 4. Consulta por DoH

El CLI, la plataforma web y el Service Worker consultan por DNS over HTTPS a **dos resolutores independientes** configurados en `integrity.config.json` (`config.md` §3). Referencia:

| Resolutor | Endpoint | Formato |
| --- | --- | --- |
| Cloudflare | `https://cloudflare-dns.com/dns-query` | JSON (`Accept: application/dns-json`) |
| Google | `https://dns.google/resolve` | JSON (`Accept: application/dns-json`) |

Reglas:

1. `GET` con `name=_webintegrity.<dominio>&type=TXT`.
2. `Accept: application/dns-json`.
3. Sin EDNS Client Subnet: no se envía la IP del verificador.
4. `cd=0` (la validación DNSSEC del resolutor no se desactiva).
5. `cache: "no-store"` en el cliente; el TTL del registro se ignora.
6. Timeout por consulta según `dns.timeoutMs` (por defecto 5000 ms).
7. Un `Status` distinto de `0` (NOERROR) y `3` (NXDOMAIN), un `5xx`, un timeout o un JSON inválido es `ERROR (DNS_UNAVAILABLE)`.
8. El bit `AD` se registra como información (`true` / `false` / desconocido), nunca como prueba criptográfica. La validación DNSSEC local queda para v2.
9. Los `Answer` de tipo `16` (TXT) se decodifican: se quitan las comillas de presentación, se resuelven los escapes `\"` y `\\`, y se concatenan los strings del mismo RR. Esa decodificación la hace el adaptador DoH (CLI, web o Service Worker) antes de llamar a `parseDnsTxt`/`parseDnsTxtRecords`; las funciones de `core` reciben los strings ya decodificados y rechazan comillas literales.
10. Se ignoran los `Answer` de otros tipos, salvo `CNAME` (ver §3).

### Comparación entre resolutores

Se comparan los **objetos canónicos parseados**, no las cadenas crudas. Diferencias de mayúsculas, espacios u orden no cuentan.

| Situación | Resultado |
| --- | --- |
| Ambos resolutores devuelven el mismo objeto canónico | `OK` |
| Ambos devuelven NXDOMAIN | `NO_TXT` (`FAIL`) |
| Uno devuelve TXT y el otro NXDOMAIN | `DNS_INCONSISTENT` (`ERROR`) |
| Ambos devuelven TXT pero con `project`/`chain`/`registry` distintos | `DNS_INCONSISTENT` (`ERROR`) |
| Una respuesta contradice un valor fijado en la configuración (`projectId`, `chainId`, `registry`) | `FAIL` con el código específico de §5 |
| Uno falla por timeout y el otro responde | `DNS_INCONSISTENT` (`ERROR`) |

La política de alertas ante `ERROR` está en `cli-output.md` §6: no se alerta hasta la tercera ejecución seguida.

## 5. Validación contra la configuración

El TXT no es autosuficiente: el verificador lo contrasta con los valores fijados en `integrity.config.json` y con el contrato.

| Comprobación | Condición | Resultado |
| --- | --- | --- |
| `CHAIN_MISMATCH` | `chain` del TXT ≠ `chainId` de la configuración | `FAIL` |
| `REGISTRY_MISMATCH` | `registry` del TXT ≠ `registry` de la configuración (comparación sin distinguir mayúsculas) | `FAIL` |
| `PROJECT_MISMATCH` | `projectId` fijado en la configuración y distinto del TXT | `FAIL` |
| `PROJECT_ID` (opcional) | `adminOriginal` fijado en la configuración y `keccak256(abi.encode(domain, adminOriginal))` ≠ `project` del TXT | `FAIL` |
| `TXT_CHANGED` | `watch` ve un `project` distinto del último observado | alerta inmediata |

El chequeo de derivación es **opcional**: por defecto no se ejecuta. `adminOriginal` no viaja en el TXT ni se guarda en el contrato; se fija en `integrity.config.json` o se recupera con `--deep` leyendo `ProjectRegistered` (`read-api.md` §4). Publicarlo en el TXT no aportaría seguridad: quien controla el DNS puede publicar un proyecto propio y registrarlo on-chain; la mitigación real es que `watch` fije `projectId` y `adminPinned` en su configuración.

Para ejecutar la derivación, `adminOriginal` requiere el `domain` de la configuración: en `validateDnsTxt`, `expected.domain` debe acompañar a `expected.adminOriginal`. Si falta, se propaga el error `INVALID_DOMAIN` de `projectId` (es un error de uso/configuración, no un hallazgo `FAIL` del TXT).

## 6. Cambios y propagación

- Un cambio de TXT puede tardar en propagarse. `watch` compara el valor observado con el último guardado y alerta ante cualquier cambio, incluso si el nuevo valor es coherente.
- Si los dos resolutores discrepan, no se reintenta en la misma ejecución: se reporta `ERROR` y se deja que la siguiente ejecución (15 minutos después) confirme.
- `verify` no hace *cache busting* de DNS. La opción `--bust` de `manifest-v2.md` §4 aplica solo a HTTP, no a DNS.
- El TTL se ignora en la verificación, pero se recomienda uno bajo (300 s o menos) para que una revocación de TXT surta efecto rápido.

## 7. Vectores de prueba

Se añaden a `core/test-vectors.json` bajo la clave `dnsTxt`. Formato:

```json
{
  "dnsTxt": [
    {
      "input": "v=1;chain=8453;registry=0x1111111111111111111111111111111111111111;project=0x2222222222222222222222222222222222222222222222222222222222222222",
      "expected": {
        "v": 1,
        "chain": 8453,
        "registry": "0x1111111111111111111111111111111111111111",
        "project": "0x2222222222222222222222222222222222222222222222222222222222222222"
      }
    },
    {
      "input": "V=1; Chain=8453 ; REGISTRY=0x1111111111111111111111111111111111111111; Project=0x2222222222222222222222222222222222222222222222222222222222222222;",
      "expected": {
        "v": 1,
        "chain": 8453,
        "registry": "0x1111111111111111111111111111111111111111",
        "project": "0x2222222222222222222222222222222222222222222222222222222222222222"
      }
    },
    { "input": "v=1;chain=8453;registry=0x1111111111111111111111111111111111111111", "error": "TXT_MISSING_KEY" },
    { "input": "v=1;chain=8453;chain=84532;registry=0x1111111111111111111111111111111111111111;project=0x2222222222222222222222222222222222222222222222222222222222222222", "error": "TXT_DUPLICATE_KEY" },
    { "input": "v=1;chain=8453;registry=0x1111111111111111111111111111111111111111;project=0x2222222222222222222222222222222222222222222222222222222222222222;foo=bar", "error": "TXT_UNKNOWN_KEY" },
    { "input": "v=2;chain=8453;registry=0x1111111111111111111111111111111111111111;project=0x2222222222222222222222222222222222222222222222222222222222222222", "error": "TXT_UNSUPPORTED_VERSION" }
  ]
}
```

Casos mínimos que deben existir:

- Forma canónica sin espacios.
- Mayúsculas, espacios y orden distinto.
- Punto y coma final.
- Registro partido en dos strings de DNS.
- Dos RR idénticos (válido) y dos RR distintos (`TXT_AMBIGUOUS`).
- Un RR ajeno al protocolo junto a un RR válido (fail-closed).
- CNAME (`TXT_CNAME_DELEGATION`).
- Clave faltante, duplicada y desconocida; un typo se diagnostica como desconocida antes que como faltante.
- Versión distinta de `1`.
- Byte no ASCII y registro de más de 512 bytes.
- Dominio en punycode y dominio con mayúsculas (la consulta se hace siempre normalizada).

En los vectores `dnsTxt`, `input` puede ser un string o un arreglo de strings (character-strings del mismo RR que se concatenan en orden). Para probar el conjunto de RRs de un nombre se usa `records` (arreglo de RRs, cada uno con la misma forma que `input`) y, si corresponde, `"cname": true`; en ese caso la entrada se evalúa con la selección de registros (`NO_TXT`, `TXT_AMBIGUOUS` o `TXT_CNAME_DELEGATION`).

## 8. Decisiones abiertas

- **Negociación de versión:** `v=2` se rechaza en v1. Si en el futuro se añaden claves, se sube `v` y los verificadores v1 deben seguir rechazando lo que no entienden.
- **Múltiples registros idénticos:** se aceptan. Si un proveedor DNS los reordena, no afecta.
- **RR TXT ajenos en `_webintegrity`:** se rechazan (fail-closed), incluso si hay un RR de REBIS válido. El nombre es dedicado y no debe compartirse con verificaciones de dominio, SPF ni otros TXT.
- **CNAME:** rechazado. Si un caso real lo necesita, se abrirá un ADR con una lista de delegaciones permitidas.
- **TTL recomendado:** 300 s; no es obligatorio.
