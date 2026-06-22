const { app, BrowserWindow, Menu, shell, ipcMain, dialog, utilityProcess } = require('electron');
const path    = require('path');
const net     = require('net');
const crypto  = require('crypto');
const isDev   = process.env.NODE_ENV === 'development';

app.commandLine.appendSwitch('disable-features', 'MediaFoundation');

// Force software rendering to prevent the UI from freezing on older POS hardware
app.disableHardwareAcceleration();

let mainWindow;
let serverProcess;
let serverErrorLog = '';

const isPortFree = (port) => new Promise(resolve => {
  const s = net.createServer();
  s.once('error', () => resolve(false));
  s.once('listening', () => { s.close(); resolve(true); });
  s.listen(port);
});

const waitForServer = (retries = 30) => new Promise((resolve, reject) => {
  const http  = require('http');
  const check = () => {
    http.get('http://localhost:5000/api/auth/me', () => resolve())
      .on('error', () => {
        if (retries-- > 0) setTimeout(check, 500);
        else reject();
      });
  };
  setTimeout(check, 500);
});

async function startServer() {
  if (isDev) return;

  const free = await isPortFree(5000);
  if (!free) { console.log('Server already running'); return; }

  const serverEntry = path.join(__dirname, '../server/index.js');
  
  // Generate a random secure token signature string for this session
  const secureSecret = crypto.randomBytes(64).toString('hex');

  serverProcess = utilityProcess.fork(serverEntry, [], {
    stdio: 'pipe',
    env: {
      ...process.env,
      PORT:       '5000',
      JWT_SECRET: secureSecret,
      JWT_EXPIRE: '8h',
      NODE_ENV:   'production',
    },
  });

  serverProcess.stdout?.on('data', d => console.log('[Server]', d.toString()));
  serverProcess.stderr?.on('data', d => {
    serverErrorLog += d.toString();
    console.error('[Server]', d.toString());
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width:  1280, height: 800,
    minWidth: 1024, minHeight: 600,
    title:  'ZAIN MEDICAL STORE',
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
  } else {
    mainWindow.loadFile(path.join(__dirname, '../client/build/index.html'));
  }

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on('closed', () => { mainWindow = null; });
  buildMenu();
}

function buildMenu() {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    {
      label: 'PharmaPOS',
      submenu: [
        { label: 'About', role: 'about' },
        { type: 'separator' },
        { label: 'Quit', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { label: 'DevTools', accelerator: 'F12', role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    }
  ]));
}

ipcMain.handle('get-app-version', () => app.getVersion());

app.whenReady().then(async () => {
  if (isDev) {
    createWindow();
    return;
  }

  await startServer();

  try { await waitForServer(); }
  catch {
    console.log('Server timeout — opening anyway');
    dialog.showErrorBox('Backend Error', `Failed to start the local server on port 5000.\n\nCrash Log:\n${serverErrorLog || 'No error log generated.'}`);
  }

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) serverProcess.kill();
  if (process.platform !== 'darwin') app.quit();
});