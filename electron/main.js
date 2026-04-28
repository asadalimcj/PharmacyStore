const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path    = require('path');
const { spawn } = require('child_process');
const isDev   = process.env.NODE_ENV === 'development';
const net     = require('net');

app.commandLine.appendSwitch('disable-features', 'MediaFoundation');

let mainWindow;
let serverProcess;

// ── Check if port is already in use ──
const isPortFree = (port) => new Promise(resolve => {
  const server = net.createServer();
  server.once('error', () => resolve(false));
  server.once('listening', () => { server.close(); resolve(true); });
  server.listen(port);
});

// ── Start Express backend ──
async function startServer() {
  if (isDev) return;

  const portFree = await isPortFree(5000);
  if (!portFree) {
    console.log('Port 5000 already in use — skipping server start');
    return;
  }

  // Find node executable
  const nodePath = process.platform === 'win32'
    ? path.join(process.resourcesPath, 'node', 'node.exe')
    : path.join(process.resourcesPath, 'node', 'node');

  const serverPath = path.join(process.resourcesPath, 'server', 'index.js');

  // Try bundled node first, fallback to system node
  const nodeExec = require('fs').existsSync(nodePath) ? nodePath : 'node';

  serverProcess = spawn(nodeExec, [serverPath], {
    env: {
      ...process.env,
      PORT:      '5000',
      MONGO_URI: 'mongodb://localhost:27017/pharmacy_pos',
      JWT_SECRET:'pharmpos_secret_key_2025',
      JWT_EXPIRE:'8h',
      NODE_ENV:  'production',
    },
    windowsHide: true,
  });

  serverProcess.stdout.on('data', d => console.log('[Server]', d.toString()));
  serverProcess.stderr.on('data', d => console.error('[Server Error]', d.toString()));
  serverProcess.on('close', code => console.log('[Server] exited:', code));
}

// ── Wait for server to be ready ──
const waitForServer = (url, retries = 20) => new Promise((resolve, reject) => {
  const http = require('http');
  const check = () => {
    http.get(url, res => {
      if (res.statusCode < 500) resolve();
      else setTimeout(check, 500);
    }).on('error', () => {
      if (retries-- > 0) setTimeout(check, 500);
      else reject(new Error('Server did not start'));
    });
  };
  check();
});

// ── Create splash window ──
function createSplash() {
  const splash = new BrowserWindow({
    width:       400,
    height:      300,
    transparent: false,
    frame:       false,
    alwaysOnTop: true,
    resizable:   false,
    center:      true,
    backgroundColor: '#0d9488',
    webPreferences: { contextIsolation: true }
  });
  splash.loadFile(path.join(__dirname, 'splash.html'));
  return splash;
}

// ── Create main window ──
function createWindow() {
  mainWindow = new BrowserWindow({
    width:           1280,
    height:          800,
    minWidth:        1024,
    minHeight:       600,
    title:           'PharmaPOS',
    backgroundColor: '#f9fafb',
    webPreferences: {
      preload:          path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration:  false,
    },
    show: false,
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../client/build/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  buildMenu();
}

// ── App menu ──
function buildMenu() {
  const template = [
    {
      label: 'PharmaPOS',
      submenu: [
        { label: 'About PharmaPOS', role: 'about' },
        { type: 'separator' },
        { label: 'Quit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Reload',            accelerator: 'CmdOrCtrl+R',       role: 'reload' },
        { label: 'Force Reload',      accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { label: 'Toggle DevTools',   accelerator: 'F12',               role: 'toggleDevTools' },
        { type: 'separator' },
        { label: 'Actual Size',       role: 'resetZoom' },
        { label: 'Zoom In',           role: 'zoomIn' },
        { label: 'Zoom Out',          role: 'zoomOut' },
        { type: 'separator' },
        { label: 'Toggle Fullscreen', accelerator: 'F11', role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { label: 'Minimize', role: 'minimize' },
        { label: 'Maximize', click: () => mainWindow?.maximize() },
        { label: 'Close',    role: 'close' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── IPC ──
ipcMain.handle('get-app-version',     () => app.getVersion());
ipcMain.handle('show-confirm-dialog', async (_, message) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'question', buttons: ['Yes', 'No'],
    title: 'Confirm', message,
  });
  return result.response === 0;
});

// ── Lifecycle ──
app.whenReady().then(async () => {
  if (isDev) {
    createWindow();
    return;
  }

  // Production: show splash → start server → open app
  const splash = createSplash();
  await startServer();

  try {
    await waitForServer('http://localhost:5000/api/auth/me');
  } catch {
    console.log('Server check timed out — opening app anyway');
  }

  createWindow();
  mainWindow.once('ready-to-show', () => {
    splash.destroy();
    mainWindow.show();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (serverProcess) serverProcess.kill();
});