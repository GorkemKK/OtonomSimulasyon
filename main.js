const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 820,
    minWidth: 1000,
    minHeight: 600,
    icon: path.join(__dirname, 'logo.png'),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: false, // needed for local file:// iframe navigation
      preload: path.join(__dirname, 'preload.js')
    },
    autoHideMenuBar: true,
    title: 'OtonomSimulasyon',
    backgroundColor: '#0f172a'
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'menu.html'));
  // mainWindow.webContents.openDevTools(); // Debug için aç
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
