/**
 * Node module-loader hook: redirect `rollup` imports to the pure-WASM
 * build (@rollup/wasm-node).
 *
 * Why: this machine has Windows Smart App Control in enforcement mode,
 * which blocks rollup's unsigned native .node addon. The WASM build is
 * functionally identical and passes the policy.
 *
 * Usage:  node --import ./scripts/rollup-wasm-hook.mjs node_modules/vite/bin/vite.js build
 */
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "rollup" || specifier.startsWith("rollup/")) {
      const wasmSpecifier = "@rollup/wasm-node" + specifier.slice("rollup".length);
      try {
        return nextResolve(wasmSpecifier, context);
      } catch {
        // fall through to normal resolution
      }
    }
    return nextResolve(specifier, context);
  },
});
