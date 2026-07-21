/**
 * Jest setup — runs before each test file.
 *
 * The app's source files are plain browser scripts that share a single global
 * `CONFIG` object (helpers.js, storage.js and api.js all reference it without
 * importing it). We expose that same object on Node's `global` so those
 * modules behave exactly as they do in the browser when required in tests.
 */
const CONFIG = require('../config');

global.CONFIG = CONFIG;
