// Error de dominio propio de REBIS. Incluye una propiedad `code` estable (ej. 'INVALID_DOMAIN')
// para que el CLI, los tests y el Service Worker puedan clasificar fallos sin parsear texto libre.
export class RebisError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'RebisError';
    this.code = code;
  }
}
