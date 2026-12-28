// Game library page shared by every system. Each page in src/pages/ passes in
// only its own catalog, so a system never loads the games of the others.
import type { Game } from './emulators/types';

type SystemId = Game['system'];

export interface SystemPage {
  id: SystemId;
  libraryTitle: string;
  // Core file name on the EmulatorJS CDN, used to prefetch it.
  ejsCoreName: string;
  games: Game[];
}

const GAMES_PER_PAGE = 3;

let system: SystemPage;
let currentPage = 1;
let searchText = '';
let currentBlobUrl: string | null = null;

// Module scripts run after the HTML is parsed, so the elements already exist.
export function startLibrary(page: SystemPage) {
  system = page;

  // The page number and search live in the URL, so reload and back keep them.
  const params = new URLSearchParams(window.location.search);
  currentPage = Number.parseInt(params.get('page') ?? '', 10) || 1;
  searchText = params.get('q') ?? '';

  const title = document.getElementById('library-title');
  if (title) title.textContent = page.libraryTitle;
  const search = document.getElementById('search-input') as HTMLInputElement | null;
  if (search) search.value = searchText;
  document.querySelector(`.system-btn[data-system="${page.id}"]`)?.setAttribute('aria-current', 'page');

  setupEventListeners();
  renderGamesPage();
  prefetchEmulatorFiles();
}

// Renders only the current page of games. Cards of other pages are not kept in
// the DOM, so their covers are neither downloaded nor held in memory.
function renderGamesPage() {
  const container = document.getElementById('games-container');
  if (!container) return;

  const query = searchText.toLowerCase().trim();
  const filtered = system.games.filter(game =>
    [game.title, game.publisher, game.genre].some(text => text.toLowerCase().includes(query))
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / GAMES_PER_PAGE));
  currentPage = Math.min(Math.max(currentPage, 1), pageCount);
  updatePagination(pageCount);

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="glass-card" style="grid-column: 1/-1; padding: 3rem; text-align: center; color: var(--color-text-muted);">
        <i class="fa-solid fa-ghost" style="font-size: 3rem; color: rgba(255,255,255,0.05); margin-bottom: 1rem; display: block;"></i>
        No games found matching your search.
      </div>
    `;
    return;
  }

  const start = (currentPage - 1) * GAMES_PER_PAGE;
  container.replaceChildren(...filtered.slice(start, start + GAMES_PER_PAGE).map(createGameCard));
}

function updatePagination(pageCount: number) {
  const nav = document.getElementById('pagination');
  const status = document.getElementById('page-status');
  const prev = document.getElementById('prev-page') as HTMLButtonElement | null;
  const next = document.getElementById('next-page') as HTMLButtonElement | null;
  if (nav) nav.hidden = pageCount === 1;
  if (status) status.textContent = `Page ${currentPage} of ${pageCount}`;
  if (prev) prev.disabled = currentPage === 1;
  if (next) next.disabled = currentPage === pageCount;

  const url = new URL(window.location.href);
  if (currentPage > 1) url.searchParams.set('page', String(currentPage));
  else url.searchParams.delete('page');
  if (searchText) url.searchParams.set('q', searchText);
  else url.searchParams.delete('q');
  window.history.replaceState(null, '', url);
}

function createGameCard(game: Game): HTMLElement {
  const isPlayable = !!game.romUrl;
  const isOnline = isPlayable && game.romUrl.includes("https");
  
  const card = document.createElement('div');
  card.className = `glass-card game-card`;
  card.innerHTML = `
    <div class="game-cover-wrapper ${game.gradientClass}">
      ${game.coverImage 
        ? `<img src="${game.coverImage}" class="game-cover-art" alt="${game.title}" decoding="async" />`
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

  card.addEventListener('click', () => {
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

// A ROM is downloaded only when its game is clicked. The controller cancels that
// download if the game is closed or another one is launched.
let romAbort: AbortController | null = null;
// Bumped on every launch/close so an async launch can tell it was superseded.
let launchId = 0;

function cancelRomDownload() {
  romAbort?.abort();
  romAbort = null;
}

// Neo Geo romsets are handed to EmulatorJS by path (see launchGame), so they
// are never downloaded here.
function isArcadeRom(system: SystemId, url: string): boolean {
  return system === 'neogeo' || url.toLowerCase().endsWith('.zip');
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
// EJS_pathtodata in public/player.html.
const EJS_DATA_URL = 'https://cdn.emulatorjs.org/stable/data/';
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

function prefetchEmulatorFiles() {
  if (!canPrefetch()) return;
  // loader.js adds these as plain <script>/<link> tags (no CORS mode).
  prefetchUrl(`${EJS_DATA_URL}emulator.min.js`, false);
  prefetchUrl(`${EJS_DATA_URL}emulator.min.css`, false);

  // EmulatorJS falls back to "-legacy" cores without WebGL2.
  webgl2Supported ??= !!document.createElement('canvas').getContext('webgl2');
  const core = system.ejsCoreName;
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

// Launch Emulator Player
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
  const core = system.id;

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  document.body.classList.add('emulator-open');

  // Start fetching the EmulatorJS core alongside the ROM download.
  prefetchEmulatorFiles();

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

    cancelRomDownload();
    const controller = new AbortController();
    romAbort = controller;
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
    showProgress(0, 0);

    try {
      const buffer = await fetchWithProgress(gameUrl, showProgress, controller.signal);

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

  cancelRomDownload();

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

// Event Binding
function setupEventListeners() {
  const goToPage = (page: number) => {
    currentPage = page;
    renderGamesPage();
  };
  document.getElementById('prev-page')?.addEventListener('click', () => goToPage(currentPage - 1));
  document.getElementById('next-page')?.addEventListener('click', () => goToPage(currentPage + 1));

  // A new search always starts on its first page
  document.getElementById('search-input')?.addEventListener('input', (e) => {
    searchText = (e.target as HTMLInputElement).value;
    goToPage(1);
  });

  // Close emulator
  document.getElementById('close-emulator-btn')?.addEventListener('click', closeEmulator);

  // Close setup details
  document.getElementById('close-details-btn')?.addEventListener('click', closeSetupModal);
  document.getElementById('details-modal')?.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).id === 'details-modal') closeSetupModal();
  });
}
