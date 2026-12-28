// 🎮 Funbox Retro Main Logic (N64, SNES, GBA & NEOGEO) 🎮
import { GBA_GAMES, N64_GAMES, SNES_GAMES, NEOGEO_GAMES } from "./emulators/emulators"
import { Game } from './emulators/types';

type SystemId = 'n64' | 'snes' | 'gba' | 'neogeo';

// 2. Focused Games Catalog (Matching user ROM filenames)
const FEATURED_GAMES: Game[] = [...N64_GAMES, ...SNES_GAMES, ...GBA_GAMES, ...NEOGEO_GAMES];
// 3. Global State
let currentSystem: SystemId = 'n64';
let currentBlobUrl: string | null = null;

// 4. Main Initialization
document.addEventListener('DOMContentLoaded', async () => {
  setupEventListeners();
  renderGamesGrid();
  prefetchEmulatorFiles(currentSystem);
});

// Update Controls Guide Card Content Dynamically
function updateControlsGuide() {
  const title = document.getElementById('controls-title');
  const body = document.getElementById('controls-body');
  if (!title || !body) return;

  if (currentSystem === 'n64') {
    title.textContent = 'N64 Controller Map';
    body.innerHTML = `
      <div class="control-grid">
        <div class="control-row"><span>Analog Stick</span><kbd><i class="fa-solid fa-arrows-up-down-left-right"></i> Arrows</kbd></div>
        <div class="control-row"><span>Start Button</span><kbd>Enter</kbd></div>
        <div class="control-row"><span>Button A</span><kbd>Z</kbd></div>
        <div class="control-row"><span>Button B</span><kbd>X</kbd></div>
        <div class="control-row"><span>Z Trigger</span><kbd>Shift</kbd></div>
        <div class="control-row"><span>C-Buttons</span><kbd>W, A, S, D</kbd></div>
        <div class="control-row"><span>L / R Shoulder</span><kbd>Q / E</kbd></div>
      </div>
      <p class="controllers-tip"><i class="fa-solid fa-circle-info"></i> Plug in any standard USB/Bluetooth controller (PS5, Xbox, Switch) and it will map automatically!</p>
    `;
  } else if (currentSystem === 'gba') {
    title.textContent = 'GBA Controller Map';
    body.innerHTML = `
      <div class="control-grid">
        <div class="control-row"><span>D-Pad</span><kbd><i class="fa-solid fa-arrows-up-down-left-right"></i> Arrows</kbd></div>
        <div class="control-row"><span>Start Button</span><kbd>Enter</kbd></div>
        <div class="control-row"><span>Select Button</span><kbd>Shift</kbd></div>
        <div class="control-row"><span>Button A</span><kbd>X</kbd></div>
        <div class="control-row"><span>Button B</span><kbd>Z</kbd></div>
        <div class="control-row"><span>L / R Shoulder</span><kbd>Q / E</kbd></div>
      </div>
      <p class="controllers-tip"><i class="fa-solid fa-circle-info"></i> Plug in any standard USB/Bluetooth controller (PS5, Xbox, Switch) and it will map automatically!</p>
    `;
  } else if (currentSystem === 'neogeo') {
    title.textContent = 'NEO GEO Controller Map';
    body.innerHTML = `
      <div class="control-grid">
        <div class="control-row"><span>Joystick</span><kbd><i class="fa-solid fa-arrows-up-down-left-right"></i> Arrows</kbd></div>
        <div class="control-row"><span>Start Button</span><kbd>Enter</kbd></div>
        <div class="control-row"><span>Select / Coin</span><kbd>Shift</kbd></div>
        <div class="control-row"><span>Button A</span><kbd>Z</kbd></div>
        <div class="control-row"><span>Button B</span><kbd>X</kbd></div>
        <div class="control-row"><span>Button C</span><kbd>C</kbd></div>
        <div class="control-row"><span>Button D</span><kbd>V</kbd></div>
      </div>
      <p class="controllers-tip"><i class="fa-solid fa-circle-info"></i> Plug in any standard USB/Bluetooth controller (PS5, Xbox, Switch) and it will map automatically! Neo Geo's 4 face buttons (A B C D) sit on the right pad.</p>
    `;
  } else {
    title.textContent = 'SNES Controller Map';
    body.innerHTML = `
      <div class="control-grid">
        <div class="control-row"><span>D-Pad</span><kbd><i class="fa-solid fa-arrows-up-down-left-right"></i> Arrows</kbd></div>
        <div class="control-row"><span>Start Button</span><kbd>Enter</kbd></div>
        <div class="control-row"><span>Select Button</span><kbd>Shift</kbd></div>
        <div class="control-row"><span>Button A</span><kbd>X</kbd></div>
        <div class="control-row"><span>Button B</span><kbd>Z</kbd></div>
        <div class="control-row"><span>Button X</span><kbd>S</kbd></div>
        <div class="control-row"><span>Button Y</span><kbd>A</kbd></div>
        <div class="control-row"><span>L / R Shoulder</span><kbd>Q / E</kbd></div>
      </div>
      <p class="controllers-tip"><i class="fa-solid fa-circle-info"></i> Plug in any standard USB/Bluetooth controller (PS5, Xbox, Switch) and it will map automatically!</p>
    `;
  }
}

// Render library grid with filter & search
function renderGamesGrid(filterText = '') {
  const container = document.getElementById('games-container');
  const libraryTitle = document.getElementById('library-title');
  if (!container) return;
  
  // Update section title
  if (libraryTitle) {
    if (currentSystem === 'n64') {
      libraryTitle.textContent = 'N64 Games Library';
    } else if (currentSystem === 'gba') {
      libraryTitle.textContent = 'GBA Games Library';
    } else if (currentSystem === 'neogeo') {
      libraryTitle.textContent = 'NEO GEO Games Library';
    } else {
      libraryTitle.textContent = 'SNES Games Library';
    }
  }

  const query = filterText.toLowerCase().trim();

  // First filter by selected platform
  const systemGames = FEATURED_GAMES.filter(game => game.system === currentSystem);

  // Then filter by search query
  const filtered = systemGames.filter(game => {
    return game.title.toLowerCase().includes(query) || 
           game.publisher.toLowerCase().includes(query) || 
           game.genre.toLowerCase().includes(query);
  });

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="glass-card" style="grid-column: 1/-1; padding: 3rem; text-align: center; color: var(--color-text-muted);">
        <i class="fa-solid fa-ghost" style="font-size: 3rem; color: rgba(255,255,255,0.05); margin-bottom: 1rem; display: block;"></i>
        No games found matching your search.
      </div>
    `;
    return;
  }

  container.replaceChildren(...filtered.map(getGameCard));
}

// Each card is built once and then reused, so searching and switching systems
// only moves existing nodes instead of re-parsing HTML and reloading covers.
// Keyed by the game object, not game.id: ids repeat across systems (e.g. "doom").
const gameCards = new Map<Game, HTMLElement>();

function getGameCard(game: Game): HTMLElement {
  let card = gameCards.get(game);
  if (!card) {
    card = createGameCard(game);
    gameCards.set(game, card);
  }
  return card;
}

function createGameCard(game: Game): HTMLElement {
  const isPlayable = !!game.romUrl;
  const isOnline = isPlayable && game.romUrl.includes("https");
  
  const card = document.createElement('div');
  card.className = `glass-card game-card`;
  card.innerHTML = `
    <div class="game-cover-wrapper ${game.gradientClass}">
      ${game.coverImage 
        ? `<img src="${game.coverImage}" class="game-cover-art" alt="${game.title}" loading="lazy" decoding="async" />`
        : `<i class="fa-solid ${game.icon} game-cover-placeholder"></i>`
      }
      <div class="game-status-indicator">
        ${isOnline 
          ? '<span class="status-badge success"><i class="fa-solid fa-cloud"></i> Online Stream</span>'
          : '<span class="status-badge warning"><i class="fa-solid fa-hard-drive"></i> Stored locally</span>'
        }
      </div>
      <div class="play-hover-overlay">
        <div class="play-hover-btn">
          <i class="fa-solid ${isPlayable ? 'fa-play' : 'fa-gear'}"></i>
        </div>
      </div>
    </div>
    <div class="game-info-box">
      <span class="game-genre-tag">${game.genre}</span>
      <h3 class="game-title" title="${game.title}">${game.title}</h3>
      <p class="game-publisher">${game.publisher}</p>
      <div class="game-meta-row">
        <span><i class="fa-solid fa-calendar"></i> ${game.year}</span>
        <span><i class="fa-solid fa-globe"></i> NTSC-U</span>
      </div>
    </div>
  `;

  // Hovering a card for a moment starts its ROM download, so most of it is
  // done by the time the user clicks. Mouse only: on touch, the tap follows
  // immediately and the prefetch would gain nothing.
  if (isPlayable && isManagedRom(game.system, game.romUrl)) {
    card.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !canPrefetch()) return;
      window.clearTimeout(hoverPrefetchTimer);
      hoverPrefetchTimer = window.setTimeout(() => getRomDownload(game.romUrl), HOVER_PREFETCH_DELAY_MS);
    });
    card.addEventListener('pointerleave', () => window.clearTimeout(hoverPrefetchTimer));
  }

  card.addEventListener('click', () => {
    window.clearTimeout(hoverPrefetchTimer);
    if (isPlayable) {
      launchGame(game.romUrl, game.title);
    } else {
      openSetupModal(game);
    }
  });

  return card;
}

async function fetchWithProgress(
  url: string, 
  onProgress: (loaded: number, total: number) => void,
  signal: AbortSignal
): Promise<ArrayBuffer> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Failed to fetch game: ${response.statusText}`);
  }
  const contentLength = response.headers.get('content-length');
  const total = contentLength ? parseInt(contentLength, 10) : 0;
  
  if (!response.body) {
    return response.arrayBuffer();
  }
  
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.length;
    onProgress(loaded, total);
  }
  
  const allChunks = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    allChunks.set(chunk, offset);
    offset += chunk.length;
  }
  
  return allChunks.buffer;
}

// --- ROM download manager -------------------------------------------------
// One ROM download at a time, shared by hover-prefetch and launchGame, so a
// click on a game that is already prefetching picks up where it left off.
// The last finished download stays in memory so reopening a game is instant.
interface RomDownload {
  url: string;
  controller: AbortController;
  promise: Promise<ArrayBuffer>;
  loaded: number;
  total: number;
  done: boolean;
  onProgress: ((loaded: number, total: number) => void) | null;
}

let romDownload: RomDownload | null = null;
// How long the pointer must rest on a game card before its ROM is prefetched;
// keeps casual mouse movement across the grid from starting downloads.
const HOVER_PREFETCH_DELAY_MS = 400;
let hoverPrefetchTimer: number | undefined;
// Bumped on every launch/close so an async launch can tell it was superseded.
let launchId = 0;

function getRomDownload(url: string): RomDownload {
  if (romDownload && romDownload.url === url) return romDownload;
  cancelRomDownload();

  const dl = { url, controller: new AbortController(), loaded: 0, total: 0, done: false, onProgress: null } as RomDownload;
  dl.promise = fetchWithProgress(
    url,
    (loaded, total) => {
      dl.loaded = loaded;
      dl.total = total;
      dl.onProgress?.(loaded, total);
    },
    dl.controller.signal
  );
  dl.promise.then(
    () => {
      dl.done = true;
    },
    () => {
      // A failed or aborted download must not be reused by the next launch.
      if (romDownload === dl) romDownload = null;
    }
  );
  romDownload = dl;
  return dl;
}

function cancelRomDownload() {
  if (!romDownload) return;
  romDownload.controller.abort();
  romDownload = null;
}

// Neo Geo romsets are handed to EmulatorJS by path (see launchGame), so they
// never go through the ROM download manager.
function isArcadeRom(system: SystemId, url: string): boolean {
  return system === 'neogeo' || url.toLowerCase().endsWith('.zip');
}

function isManagedRom(system: SystemId, url: string): boolean {
  return url.startsWith('games/') && !isArcadeRom(system, url);
}

// Skip speculative downloads for users who asked to save data or are on 2G.
function canPrefetch(): boolean {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !(conn && (conn.saveData || /2g$/.test(conn.effectiveType ?? '')));
}

// Cartridge ROMs are stored gzipped (scripts/compress-roms.js). Checking the
// gzip magic bytes instead of the file extension also covers servers that
// already decoded the file via Content-Encoding.
async function gunzipIfNeeded(buffer: ArrayBuffer): Promise<ArrayBuffer> {
  const head = new Uint8Array(buffer, 0, Math.min(2, buffer.byteLength));
  if (head[0] !== 0x1f || head[1] !== 0x8b) return buffer;
  const stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

// --- EmulatorJS file prefetch ---------------------------------------------
// Warms the browser HTTP cache with the files player.html's EmulatorJS will
// request, so they are ready while the ROM downloads. Must stay in sync with
// EJS_pathtodata and the EJS core names used in public/player.html.
const EJS_DATA_URL = 'https://cdn.emulatorjs.org/stable/data/';
const EJS_CORE_NAMES: Record<SystemId, string> = {
  n64: 'mupen64plus_next',
  snes: 'snes9x',
  gba: 'mgba',
  neogeo: 'fbneo',
};
const prefetchedUrls = new Set<string>();
let webgl2Supported: boolean | null = null;

function prefetchUrl(url: string, crossOrigin: boolean) {
  if (prefetchedUrls.has(url)) return;
  prefetchedUrls.add(url);
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = url;
  if (crossOrigin) link.crossOrigin = 'anonymous';
  document.head.appendChild(link);
}

function prefetchEmulatorFiles(system: SystemId) {
  if (!canPrefetch()) return;
  // loader.js adds these as plain <script>/<link> tags (no CORS mode).
  prefetchUrl(`${EJS_DATA_URL}emulator.min.js`, false);
  prefetchUrl(`${EJS_DATA_URL}emulator.min.css`, false);

  // EmulatorJS falls back to "-legacy" cores without WebGL2.
  webgl2Supported ??= !!document.createElement('canvas').getContext('webgl2');
  const core = EJS_CORE_NAMES[system];
  const variant = webgl2Supported ? '' : '-legacy';
  prefetchUrl(`${EJS_DATA_URL}cores/reports/${core}.json`, true);
  prefetchUrl(`${EJS_DATA_URL}cores/${core}${variant}-wasm.data`, true);
}

function deobfuscateROM(buffer: ArrayBuffer): Uint8Array {
  const view = new Uint8Array(buffer);
  
  const hasSignature = view.length >= 4 &&
    view[0] === 0x4F && // 'O'
    view[1] === 0x42 && // 'B'
    view[2] === 0x46 && // 'F'
    view[3] === 0x53;   // 'S'
    
  if (!hasSignature) {
    return view;
  }
  
  const KEY = 0x5F;
  const decrypted = new Uint8Array(view.length - 4);
  for (let i = 4; i < view.length; i++) {
    decrypted[i - 4] = view[i] ^ KEY;
  }
  return decrypted;
}

// 5. Launch Emulator Player
async function launchGame(gameUrl: string, gameTitle: string) {
  const modal = document.getElementById('emulator-modal');
  const iframe = document.getElementById('emulator-iframe') as HTMLIFrameElement;
  const titleSpan = document.getElementById('modal-game-title');
  const loader = document.getElementById('emulator-loader');
  const progressText = document.getElementById('emulator-loader-progress');
  
  if (!modal || !iframe || !titleSpan) return;

  if (currentBlobUrl) {
    URL.revokeObjectURL(currentBlobUrl);
    currentBlobUrl = null;
  }

  const thisLaunch = ++launchId;
  titleSpan.textContent = gameTitle;
  const core = currentSystem;

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  document.body.classList.add('emulator-open');

  // Start fetching the EmulatorJS core alongside the ROM download.
  prefetchEmulatorFiles(core);

  let finalGameUrl = gameUrl;

  // Arcade cores (FBNeo / Neo Geo) identify the game by the ROM archive's
  // FILENAME (e.g. "mslug5x.zip" -> romset "mslug5x"). Downloading it into a
  // blob URL strips that name and the core reports "romset unknown", so serve
  // these ROMs by their real path and skip the deobfuscation step.
  if (gameUrl.startsWith('games/') && isArcadeRom(core, gameUrl)) {
    cancelRomDownload();
    if (loader) {
      loader.style.display = 'none';
    }
    finalGameUrl = gameUrl;
  } else if (gameUrl.startsWith('games/')) {
    if (loader) {
      loader.style.display = 'flex';
    }

    const download = getRomDownload(gameUrl);
    const showProgress = (loaded: number, total: number) => {
      if (!progressText) return;
      const loadedMB = (loaded / (1024 * 1024)).toFixed(1);
      if (loaded === 0) {
        progressText.textContent = 'Initializing download...';
      } else if (total > 0) {
        // Clamp: if the server decoded the gzip, loaded can exceed Content-Length.
        const pct = Math.min(99, Math.round((loaded / total) * 100));
        progressText.textContent = `Downloading ROM... ${pct}% (${loadedMB}MB of ${(total / (1024 * 1024)).toFixed(1)}MB)`;
      } else {
        progressText.textContent = `Downloading ROM... ${loadedMB}MB`;
      }
    };
    download.onProgress = showProgress;
    showProgress(download.loaded, download.total);

    try {
      const buffer = await download.promise;
      download.onProgress = null;

      if (progressText) {
        progressText.textContent = 'Unpacking game files...';
      }

      const romBytes = deobfuscateROM(await gunzipIfNeeded(buffer));
      if (thisLaunch !== launchId) return; // closed or replaced while unpacking
      const blob = new Blob([romBytes as any], { type: 'application/octet-stream' });
      currentBlobUrl = URL.createObjectURL(blob);
      finalGameUrl = currentBlobUrl;

      if (loader) {
        loader.style.display = 'none';
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('ROM download aborted.');
        return;
      }
      console.error('Error loading game:', err);
      if (progressText) {
        progressText.innerHTML = `<span style="color: var(--color-red);">Error: Failed to load game ROM</span>`;
      }
      return;
    }
  } else {
    cancelRomDownload();
    if (loader) {
      loader.style.display = 'none';
    }
  }

  const playerUrl = `player.html?gameUrl=${encodeURIComponent(finalGameUrl)}&gameName=${encodeURIComponent(gameTitle)}&core=${core}`;
  iframe.src = playerUrl;
}

function closeEmulator() {
  launchId++;

  // Stop an unfinished download; a finished one stays in memory for a quick reopen.
  if (romDownload && !romDownload.done) {
    cancelRomDownload();
  } else if (romDownload) {
    romDownload.onProgress = null;
  }

  const modal = document.getElementById('emulator-modal');
  const iframe = document.getElementById('emulator-iframe') as HTMLIFrameElement;
  const loader = document.getElementById('emulator-loader');
  if (!modal || !iframe) return;

  iframe.src = 'about:blank';
  modal.style.display = 'none';
  document.body.style.overflow = 'auto';
  document.body.classList.remove('emulator-open');

  if (loader) {
    loader.style.display = 'none';
  }

  if (currentBlobUrl) {
    URL.revokeObjectURL(currentBlobUrl);
    currentBlobUrl = null;
  }
}

// Setup Modal
function openSetupModal(game: Game) {
  const modal = document.getElementById('details-modal');
  if (!modal) return;
  
  const title = document.getElementById('detail-game-title');
  const pub = document.getElementById('detail-game-publisher');
  const year = document.getElementById('detail-game-year');
  const desc = document.getElementById('detail-game-desc');
  const path = document.getElementById('detail-expected-path');

  if (title) title.textContent = game.title;
  if (pub) pub.textContent = game.publisher;
  if (year) year.textContent = String(game.year);
  if (desc) desc.textContent = game.description;
  
  // Correctly show instructions path for ROM streaming url
  if (path) {
    path.textContent = game.romUrl || 'Online URL is not configured yet.';
  }
  
  modal.style.display = 'flex';
}

function closeSetupModal() {
  const modal = document.getElementById('details-modal');
  if (modal) modal.style.display = 'none';
}

// 6. Event Binding
function setupEventListeners() {
  // System selector buttons interaction
  const n64Btn = document.getElementById('system-btn-n64');
  const snesBtn = document.getElementById('system-btn-snes');
  const gbaBtn = document.getElementById('system-btn-gba');
  const neogeoBtn = document.getElementById('system-btn-neogeo');

  const systemButtons: Record<SystemId, HTMLElement | null> = {
    n64: n64Btn,
    snes: snesBtn,
    gba: gbaBtn,
    neogeo: neogeoBtn,
  };

  const systemAccent: Record<SystemId, string> = {
    n64: 'var(--color-gold)',
    snes: 'var(--color-blue)',
    gba: 'var(--color-green)',
    neogeo: 'var(--color-red)',
  };

  const selectSystem = (system: SystemId) => {
    currentSystem = system;

    // Update active class on buttons
    (Object.keys(systemButtons) as SystemId[]).forEach((key) => {
      systemButtons[key]?.classList.toggle('active', key === system);
    });

    // Update library subtitle border color to match the selected system
    const headerTitle = document.getElementById('library-title');
    if (headerTitle) {
      headerTitle.style.borderLeftColor = systemAccent[system];
    }

    updateControlsGuide();
    renderGamesGrid((document.getElementById('search-input') as HTMLInputElement | null)?.value);
    prefetchEmulatorFiles(system);
  };

  n64Btn?.addEventListener('click', () => selectSystem('n64'));
  snesBtn?.addEventListener('click', () => selectSystem('snes'));
  gbaBtn?.addEventListener('click', () => selectSystem('gba'));
  neogeoBtn?.addEventListener('click', () => selectSystem('neogeo'));

  // Search input
  document.getElementById('search-input')?.addEventListener('input', (e) => {
    const val = (e.target as HTMLInputElement).value;
    renderGamesGrid(val);
  });

  // Close emulator
  document.getElementById('close-emulator-btn')?.addEventListener('click', closeEmulator);

  // Close setup details
  document.getElementById('close-details-btn')?.addEventListener('click', closeSetupModal);
  document.getElementById('details-modal')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'details-modal') closeSetupModal();
  });
}
