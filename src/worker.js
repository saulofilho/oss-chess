import { think } from './brain.js'; onmessage = e => { const { id, fen, past, level } = e.data; postMessage({ id, ...think(fen, past, level) }); };
