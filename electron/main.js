const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path   = require('path');
const { spawn } = require('child_process');
const isDev  = process.env.NODE_ENV === 'development';

let mainWindow;
let serverProcess;

// ── Start Express server as child process ──
function startServer() {
  if (isDev) return; // dev mode: server runs separately via concurrently

  const serverPath = path.join(process.resourcesPath, 'server', 'index.js');
  serverProcess = spawn('node', [serverPath], {
    env: {
      ...process.env,
      PORT:      '5000',
      MONGO_URI: 'mongodb://localhost:27017/pharmacy_pos',
      JWT_SECRET:'pharmpos_secret_key',
      JWT_EXPIRE:'8h',
      NODE_ENV:  'production'
    }
  });

  serverProcess.stdout.on('data', d => console.log('[Server]', d.toString()));
  serverProcess.stderr.on('data', d => console.error('[Server Error]', d.toString()));
  serverProcess.on('close', code => console.log('[Server] exited with code', code));
}
// ── Splash screen ──
function createSplash() {
  const splash = new BrowserWindow({
    width:           400,
    height:          300,
    transparent:     true,
    frame:           false,
    alwaysOnTop:     true,
    resizable:       false,
    center:          true,
  });
  splash.loadFile(path.join(__dirname, 'splash.html'));

  // After 2.5s close splash and open main window
  setTimeout(() => {
    createWindow();
    mainWindow.once('ready-to-show', () => {
      splash.destroy();
      mainWindow.show();
    });
  }, 2500);
}

// Then in app.whenReady() replace createWindow() with:
// isDev ? createWindow() : createSplash();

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
      preload:            path.join(__dirname, 'preload.js'),
      contextIsolation:   true,
      nodeIntegration:    false,
    },
    show: false, // show after ready-to-show
  });

  // Load app
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../client/build/index.html'));
  }

  // Show when ready — prevents white flash
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  // Open external links in default browser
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
        { label: 'Reload',          accelerator: 'CmdOrCtrl+R',     role: 'reload' },
        { label: 'Force Reload',    accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { label: 'Toggle DevTools', accelerator: 'F12',              role: 'toggleDevTools' },
        { type: 'separator' },
        { label: 'Actual Size',     role: 'resetZoom' },
        { label: 'Zoom In',         role: 'zoomIn' },
        { label: 'Zoom Out',        role: 'zoomOut' },
        { type: 'separator' },
        { label: 'Toggle Fullscreen', accelerator: 'F11', role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { label: 'Minimize', role: 'minimize' },
        { label: 'Maximize', click: () => mainWindow.maximize() },
        { label: 'Close',    role: 'close' }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// ── IPC handlers ──
ipcMain.handle('get-app-version', () => app.getVersion());
ipcMain.handle('show-confirm-dialog', async (_, message) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type:    'question',
    buttons: ['Yes', 'No'],
    title:   'Confirm',
    message,
  });
  return result.response === 0;
});

// ── Electron lifecycle ──
app.whenReady().then(() => {
  startServer();

  // Wait for server to be ready in production
  if (!isDev) {
    setTimeout(createWindow, 2000);
  } else {
    isDev ? createWindow() : createSplash();
  }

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