// Stand-in for the Lamp scene in the live build (Lamp is off for players: LAMP_ENABLED).
// vite.config.js swaps main.js's import of ./scenes/Lamp.js for this file during `vite build`,
// so none of Lamp's code ships. The dev server and the tests still use the real Lamp.js.
export const Lamp = null;
