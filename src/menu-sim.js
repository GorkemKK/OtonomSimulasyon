/**
 * @file menu-sim.js
 * @description Ana menü arka planında sadece görsel amaçlı çalışan hafifletilmiş simülasyon döngüsü.
 */

const bgCanvas = document.getElementById("menuBgCanvas");
const bgCtx = bgCanvas.getContext("2d");

function resizeBgCanvas() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
}
resizeBgCanvas();
window.addEventListener("resize", resizeBgCanvas);

// Harita yükleme
// Harita menu.html içindeki script ile `world` değişkenine (global const) yüklendi.
let bgWorld;
if (typeof world !== "undefined") {
    bgWorld = world;
} else {
    bgWorld = new World(new Graph());
}

// Viewport ve trafik
const bgViewport = new Viewport(bgCanvas, 1);
const bgTrafficMgr = new TrafficManager(bgWorld, 10); // Sabit 10 araba

// Animasyon döngüsü
let bgFrameCount = 0;

function animateBg() {
    // Canvas boyutu değişirse temizlenir, yoksa her frame kendini yeniden çizer
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    bgViewport.center = new Point(bgCanvas.width / 2, bgCanvas.height / 2);

    bgTrafficMgr.update([]); // Trafik araçlarının güncellemesi

    // Kameranın takip edeceği araç (eğer trafik varsa ilk aracı takip et)
    const targetCar = bgTrafficMgr.cars.length > 0 ? bgTrafficMgr.cars[0] : null;

    if (targetCar) {
        // Kamerayı yumuşak bir şekilde hedefe kaydır
        bgViewport.offset.x = -targetCar.x;
        bgViewport.offset.y = -targetCar.y;
    }

    bgViewport.reset();
    const viewPoint = scale(bgViewport.getOffset(), -1);

    // Arka plan haritasını çiz (Gece modu yok, standart)
    bgWorld.draw(bgCtx, viewPoint, false, 3000);
    
    // Trafik araçlarını çiz
    bgTrafficMgr.draw(bgCtx);
    bgCtx.restore();

    bgFrameCount++;
    requestAnimationFrame(animateBg);
}

// Menü simülasyonunu başlat
animateBg();
