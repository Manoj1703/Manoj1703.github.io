// Stands in for @dimforge/rapier3d-compat (aliased in vite.config.ts): same Rapier version, but the
// physics engine ships as a real .wasm file (compiled off the main thread) instead of a 2 MB base64 string.
export * from '@dimforge/rapier3d'
export const init = async () => {}
