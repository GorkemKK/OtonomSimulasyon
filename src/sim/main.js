/**
 * @file main.js
 * @description Ana simülasyon döngüsü, genetik algoritma, trafik ve HUD yönetimi.
 */

// Canvas kurulumu
const carCanvas     = document.getElementById("carCanvas");
const networkCanvas = document.getElementById("networkCanvas");
const miniMapCanvas = document.getElementById("miniMapCanvas");
const graphCanvas   = document.getElementById("graphCanvas");

let viewport = null;

const urlParams = new URLSearchParams(window.location.search);
const isManualMode = urlParams.get('mode') === 'manual';

const PANEL_WIDTH = isManualMode ? 0 : 480; // sağ panel sabit genişlik

if (isManualMode) {
    document.getElementById('rightPanel').style.display = 'none';
    document.getElementById('hudInfo').style.display = 'none';
    const rightToggle = document.getElementById('rightToggleBtn');
    if (rightToggle) rightToggle.style.display = 'none';
    
    // GTA style minimap for manual drive mode
    const minimapCanvas = document.getElementById("miniMapCanvas");
    if (minimapCanvas) {
        document.body.appendChild(minimapCanvas);
        minimapCanvas.classList.add("gta-minimap");
    }
}

function resizeCanvas() {
    const rightPanel = document.getElementById("rightPanel");
    const isCollapsed = rightPanel && rightPanel.classList.contains("collapsed");
    const activePanelWidth = isManualMode || isCollapsed ? 0 : 480;

    carCanvas.width  = window.innerWidth - activePanelWidth;
    carCanvas.height = window.innerHeight;
    
    // Sağ panel canvas'ları her zaman sabit boyutta tutulmalı ki animasyon sırasında bozulmasın
    networkCanvas.width = 480;
    networkCanvas.height = window.innerHeight - 120;
    miniMapCanvas.width = 480;
    miniMapCanvas.height = 480;
    graphCanvas.width = 480;
    graphCanvas.height = window.innerHeight - 150;
    
    // Viewport varsa merkezini güncelle (kamera kaymalarını önler)
    if (viewport && typeof Point !== "undefined") {
        viewport.center = new Point(carCanvas.width / 2, carCanvas.height / 2);
    }
}

resizeCanvas(); // başlangıç boyutu
window.addEventListener("resize", resizeCanvas); // pencere boyutu değişince güncelle


const carCtx     = carCanvas.getContext("2d");
const networkCtx = networkCanvas.getContext("2d");

// Viewport & Minimap
viewport = new Viewport(carCanvas, 1);
const miniMap  = new MiniMap(miniMapCanvas, world.graph, 480);

// Dashboard kurulumu
function setupDashboard() {
    const dashboard = document.getElementById("dashboard");
    if (!dashboard) return;
    
    if (isManualMode) {
        dashboard.classList.remove("hidden");
        const rpmBarsContainer = document.getElementById("rpmBars");
        if (rpmBarsContainer) {
            rpmBarsContainer.innerHTML = '';
            for (let i = 0; i < 10; i++) {
                const bar = document.createElement("div");
                bar.className = "rpm-bar";
                bar.style.height = (5 + i * 2) + "px"; // Kademeli yükseklik
                rpmBarsContainer.appendChild(bar);
            }
        }
    } else {
        dashboard.classList.add("hidden");
    }
}
setupDashboard();

// Dashboard güncelleme
function updateDashboard() {
    if (!isManualMode || !bestCar) return;
    
    // Hız hesaplama (Oyun birimi ~ 35 km/h'e denk geliyor)
    let displaySpeed = Math.abs(bestCar.speed) * 35; 
    document.getElementById("dashSpeed").innerText = Math.round(displaySpeed);
    
    // İbre ilerlemesi (235 tam boş, 0 tam dolu)
    const maxGameSpeed = bestCar.maxSpeed * 35;
    let progress = displaySpeed / maxGameSpeed;
    if (progress > 1) progress = 1;
    
    const ring = document.getElementById("speedProgress");
    if (ring) ring.style.strokeDashoffset = 235 - (235 * progress);
    
    // RPM hesaplama (Hız ve gaza basma durumuna göre)
    let rpmLevel = progress * 10;
    if (bestCar.controls.forward) {
        rpmLevel += Math.random() * 1.5;
    }
    if (rpmLevel > 10) rpmLevel = 10;
    
    const bars = document.getElementById("rpmBars");
    if (bars && bars.children) {
        for (let i = 0; i < bars.children.length; i++) {
            bars.children[i].className = "rpm-bar"; 
            if (i < rpmLevel) {
                if (i >= 8) bars.children[i].classList.add("danger");
                else if (i >= 6) bars.children[i].classList.add("warning");
                else bars.children[i].classList.add("active");
            }
        }
    }
}

// Modüller
const learningGraph = new LearningGraph(graphCanvas);
const savedTrafficCount = localStorage.getItem("trafficCount");
const initialTraffic = savedTrafficCount ? parseInt(savedTrafficCount, 10) : 5;
const trafficMgr    = new TrafficManager(world, initialTraffic);
const fitnessSys    = new FitnessSystem(world, 100);

// Tam ekran harita (Fullscreen Map)
let fullMap = null;
let isFullMapOpen = false;

window.openFullMap = function() {
    const overlay = document.getElementById("fullMapOverlay");
    if (!overlay) return;
    overlay.classList.remove("hidden");
    isFullMapOpen = true;
    
    const fCanvas = document.getElementById("fullMapCanvas");
    if (!fCanvas) return;
    fCanvas.width = window.innerWidth;
    fCanvas.height = window.innerHeight;
    
    if (!fullMap) {
        fullMap = new MiniMap(fCanvas, world.graph, Math.min(fCanvas.width, fCanvas.height));
        fullMap.isExpanded = true;
        fullMap.customOffset = new Point(0, 0);
        fullMap.customZoom = 1;
        
        let isDragging = false;
        let lastMousePos = null;
        
        fCanvas.addEventListener("mousedown", (e) => {
            isDragging = true;
            lastMousePos = { x: e.clientX, y: e.clientY };
        });
        window.addEventListener("mouseup", () => isDragging = false);
        window.addEventListener("mousemove", (e) => {
            if (isDragging && lastMousePos) {
                const dx = e.clientX - lastMousePos.x;
                const dy = e.clientY - lastMousePos.y;
                fullMap.customOffset.x -= dx / fullMap.customZoom;
                fullMap.customOffset.y -= dy / fullMap.customZoom;
                lastMousePos = { x: e.clientX, y: e.clientY };
            }
        });
        fCanvas.addEventListener("wheel", (e) => {
            e.preventDefault();
            const zoomAmount = 0.1;
            if (e.deltaY < 0) fullMap.customZoom *= (1 + zoomAmount);
            else fullMap.customZoom *= (1 - zoomAmount);
        }, { passive: false });
    }
}

window.closeFullMap = function() {
    const overlay = document.getElementById("fullMapOverlay");
    if (overlay) overlay.classList.add("hidden");
    isFullMapOpen = false;
}


// Simülasyon durumu
const savedCarCount = localStorage.getItem("carCount");
let N = savedCarCount ? parseInt(savedCarCount, 10) : 50;
if (isManualMode) N = 1; // Manuel modda sadece 1 araç
const TRAIN_WITH_MULTI_CARS = true;
const AI_TRAFFIC_VIEW_DISTANCE = 240;
const AI_TRAFFIC_VIEW_DISTANCE_SQ = AI_TRAFFIC_VIEW_DISTANCE * AI_TRAFFIC_VIEW_DISTANCE;
const MAX_NEARBY_AI_OBSTACLES = 6;
const VISIBLE_TRAINING_CARS = 16;
const ELITE_BRAIN_COUNT = 6;
const ELITE_CLONE_COUNT = 28;

// Kaydedilmiş oturumu geri yükle
const initSaved = StorageManager.loadBestBrain();
let generation  = initSaved ? initSaved.generation : 1;
let allTimeBest = StorageManager.getAllTimeBest();
let cars        = generateCars(N);
let bestCar     = cars[0];
let allDamaged  = false;
let frameCount  = 0;
let eliteBrains = [];

fitnessSys.reset(N);

// Stuck detection: her araba için son kontrol pozisyonu
let stuckTrackers = newStuckTrackers();

loadBrainIntoCars();

const roadBorders = world.roadBorders.map((s) => [s.p1, s.p2]);
const borderHash = new SpatialHash(250);
roadBorders.forEach(b => borderHash.insertSegment(b));

// Takılma ve dairesel hareket tespiti
// Farklı zaman aralıklarındaki minimum yer değiştirme eşikleri
const STUCK_CHECKS = [
    { interval: 150,  minDist: 10,  idx: 0 },
    { interval: 300,  minDist: 80,  idx: 1 },
    { interval: 600,  minDist: 180, idx: 2 },
    { interval: 900,  minDist: 320, idx: 3 },  // orta-büyük döngü
    { interval: 1500, minDist: 650, idx: 4 },  // blok seviyesi döngü
];

function newStuckTrackers() {
    return Array.from({ length: N }, () => [
        { x: null, y: null },
        { x: null, y: null },
        { x: null, y: null },
        { x: null, y: null },
        { x: null, y: null },
    ]);
}

function checkStuck() {
    if (isManualMode) return; // Serbest sürüşte araç yok olmaz
    for (const check of STUCK_CHECKS) {
        if (frameCount % check.interval !== 0) continue;
        for (let i = 0; i < cars.length; i++) {
            const car = cars[i];
            if (car.damaged) continue;

            const tr = stuckTrackers[i][check.idx];
            if (tr.x !== null) {
                const dist = Math.hypot(car.x - tr.x, car.y - tr.y);
                
                // Akıllı Bekleme Kontrolü: Gerçekten duruyorsa (hız < 0.05) ve önünde engel varsa bekle
                let isWaiting = false;
                if (Math.abs(car.speed) < 0.1 && car.sensor) {
                    // Ön taraftaki 3 ışından herhangi biri ışık veya araba görüyorsa
                    const mid = Math.floor(car.sensor.rayCount / 2);
                    for (let r = mid - 1; r <= mid + 1; r++) {
                        const reading = car.sensor.readings[r];
                        if (reading && (reading.type === "light" || reading.type === "car") && reading.offset < 0.7) {
                            isWaiting = true;
                            break;
                        }
                    }
                }

                if (dist < check.minDist && !isWaiting) {
                    car.damaged = true;
                }
            }
            tr.x = car.x;
            tr.y = car.y;
        }
    }
}




function discardAndNotify() {
    StorageManager.clearState();
    eliteBrains = [];
    uiManager.showToast("🗑️ Tüm kayıtlar silindi - sıfırdan başlıyor...", true);
    setTimeout(() => {
        generation  = 1;
        allTimeBest = 0;
        restartGeneration(false);
    }, 1200);
}

// Rastgele başlangıç beyni oluşturma
function buildSeedBrain(inputCount, rayCount = 7, hiddenCount = 8) {
    return new NeuralNetwork([inputCount, hiddenCount, 4]);
}

// Beyin yükleme ve genetik operatörler
function cloneBrain(brain) {
    return JSON.parse(JSON.stringify(brain));
}

function captureEliteBrains() {
    eliteBrains = cars
        .filter((car) => car?.brain)
        .sort((a, b) => b.fittness - a.fittness)
        .slice(0, ELITE_BRAIN_COUNT)
        .map((car) => cloneBrain(car.brain));
}

function loadBrainIntoCars() {
    const saved    = StorageManager.loadBestBrain();
    const expectedInputCount = (cars[0].sensor.rayCount * 3) + 1;

    // Kayıtlı beyin yapısı güncel sensör sayısıyla eşleşmiyorsa sıfırla
    const savedIsValid = saved &&
        saved.brain &&
        saved.brain.levels &&
        saved.brain.levels[0].inputs.length === expectedInputCount;

    const seedBrain = savedIsValid
        ? cloneBrain(saved.brain)
        : buildSeedBrain(expectedInputCount);
    const sourceBrains = eliteBrains.length > 0
        ? eliteBrains.map((brain) => cloneBrain(brain))
        : [seedBrain];

    for (let i = 0; i < cars.length; i++) {
        if (i < sourceBrains.length) {
            cars[i].brain = cloneBrain(sourceBrains[i]);
            continue; // elitleri bozmadan taşı
        }

        // Genetik Çaprazlama (Crossover)
        const parent1 = sourceBrains[Math.floor(Math.random() * sourceBrains.length)];
        const parent2 = sourceBrains[Math.floor(Math.random() * sourceBrains.length)];
        cars[i].brain = NeuralNetwork.crossover(parent1, parent2);

        // Her 10 nesilde yerel minimumdan çıkmak için mutasyon oranını artır
        const escapeBoost = (generation % 10 === 0) ? 1.5 : 1.0;
        const baseRate    = i < ELITE_CLONE_COUNT ? 0.06 : (i < 60 ? 0.16 : 0.32);
        NeuralNetwork.mutate(cars[i].brain, baseRate * escapeBoost);
    }

    if (saved && !savedIsValid) {
        StorageManager.clearState(); // eski uyumsuz brain'i temizle
        uiManager.showToast("⚠️ Eski kayıt uyumsuz - sıfırdan başlıyor (sensör eklendi)", true);
    }
}


// Araba üretimi
function generateCars(N) {
    const starts = world.markings.filter((m) => m instanceof Start);
    let startPoint, dir;
    if (starts.length > 0) {
        startPoint = starts[0].center;
        dir = starts[0].directionVector;
    } else if (world.graph.segments.length > 0) {
        const seg = world.graph.segments[0];
        startPoint = new Point(seg.p1.x, seg.p1.y);
        dir = new Point(seg.p2.x - seg.p1.x, seg.p2.y - seg.p1.y);
    } else {
        startPoint = new Point(100, 100);
        dir = new Point(0, -1);
    }
    const startAngle = -angle(dir) + Math.PI / 2;

    // Tüm AI araçlarını başlangıç noktasının merkezinde başlat (birbirleriyle çarpışmadıkları için yol dışına taşma engellenir)
    const roadWidth = world.roadWidth || 100;
    const laneOff   = 0;
    const perpAngle = startAngle - Math.PI / 2;
    const offX = Math.sin(perpAngle) * laneOff;
    const offY = Math.cos(perpAngle) * laneOff;

    return Array.from({ length: N }, (_, index) => {
        let spawnX = startPoint.x + offX;
        let spawnY = startPoint.y + offY;

        const type = isManualMode ? "KEYS" : "AI";
        return new Car(spawnX, spawnY, 30, 50, type, startAngle);
    });
}

function getNearbyAICars(index) {
    const source = cars[index];
    const nearby = [];

    for (let i = 0; i < cars.length; i++) {
        if (i === index) continue;

        const other = cars[i];
        if (other.damaged || !other.polygon) continue;

        const dx = other.x - source.x;
        const dy = other.y - source.y;
        const distSq = dx * dx + dy * dy;
        if (distSq > AI_TRAFFIC_VIEW_DISTANCE_SQ) continue;

        nearby.push({ car: other, distSq });
    }

    nearby.sort((a, b) => a.distSq - b.distSq);
    return nearby
        .slice(0, MAX_NEARBY_AI_OBSTACLES)
        .map((entry) => entry.car);
}

// Yeni nesil geçişi
function restartGeneration(autoSave = true) {
    const score = Math.floor(bestCar?.fittness ?? 0);
    if (autoSave) {
        captureEliteBrains();
    } else {
        eliteBrains = [];
    }

    if (autoSave && bestCar?.brain) {
        StorageManager.saveState(bestCar.brain, generation + 1, score);
        if (score > allTimeBest) allTimeBest = score;
        uiManager.showToast(`🚗 Nesil ${generation}     Skor: ${score}     Tüm Zaman En İyi: ${allTimeBest}`);
    }

    learningGraph.record(generation, score);

    generation++;
    cars         = generateCars(N);
    bestCar      = cars[0];
    allDamaged   = false;
    frameCount   = 0;
    stuckTrackers = newStuckTrackers();

    trafficMgr.reset();
    fitnessSys.reset(N);
    loadBrainIntoCars();
    uiManager.updateHUD(generation, bestCar, cars.length, allTimeBest);
}

// Ana animasyon döngüsü
let lastTime = 0;
const FPS_CAP = 1000 / 60; // Maksimum 60 FPS

function animate(time) {
    const t = time || 0;
    
    // FPS Sabitleyici: Eğer son kareden bu yana yeterli zaman geçmediyse bekle
    if (t - lastTime < FPS_CAP) {
        requestAnimationFrame(animate);
        return;
    }
    lastTime = t;
    
    frameCount++;

    // Takılma / döngü kontrolü
    checkStuck();

    // Kırmızı ışıkların oluşturduğu dinamik sınırlar
    const lightBorders = [];
    if (world.lights) {
        for (const light of world.lights) {
            if (light.state === "red") {
                const border = [light.border.p1, light.border.p2];
                border.isLight = true;
                lightBorders.push(border);
            }
        }
    }

    // Fizik güncellemesi
    if (uiManager.isTrafficEnabled) {
        const trafficBorders = roadBorders.concat(lightBorders);
        trafficMgr.update(trafficBorders);
    }
    const activeTraffic = uiManager.isTrafficEnabled ? trafficMgr.activeCars : [];
    
    for (let i = 0; i < cars.length; i++) {
        const dynamicTraffic = TRAIN_WITH_MULTI_CARS
            ? activeTraffic
            : activeTraffic.concat(getNearbyAICars(i));
            
        // SpatialHash ile sadece aracın çevresindeki duvarları sorgula
        const localBorders = borderHash.query(cars[i].x, cars[i].y, 250);
        for (const lb of lightBorders) localBorders.push(lb);

        cars[i].update(localBorders, dynamicTraffic);
    }

    // Fitness güncellemesi
    fitnessSys.update(cars);

    // En iyi aracı seç
    bestCar = cars.reduce((best, c) =>
        c.fittness > best.fittness ? c : best, cars[0]);

    // Tüm araçlar elenince yeni nesle geç
    if (!isManualMode && !allDamaged && cars.every((c) => c.damaged)) {
        allDamaged = true;
        setTimeout(() => restartGeneration(true), 800);
    }

    // Yalnızca belirli sayıda yaşayan aracı görünür tut
    const aliveCars   = cars.filter((c) => !c.damaged);
    world.cars    = aliveCars.slice(0, VISIBLE_TRAINING_CARS);
    world.bestCar = bestCar;

    // Kamera takibi
    if (uiManager.isCameraAuto && bestCar) {
        viewport.offset.x = -bestCar.x;
        viewport.offset.y = -bestCar.y;
    }

    // Sahne çizimi
    viewport.reset();
    const viewPoint = scale(viewport.getOffset(), -1);

    world.draw(carCtx, viewPoint, false, 3000);
    if (uiManager.isTrafficEnabled) {
        trafficMgr.draw(carCtx);
    }
    
    updateDashboard();

    // Checkpointleri çiz (dünya koordinatlarında, world.draw sonrası)
    const bestIdx = cars.indexOf(bestCar);
    fitnessSys.draw(carCtx, cars, bestIdx >= 0 ? bestIdx : 0);

    // En iyi arabayı binaların üstünde göster (pulsing halka + ok)
    if (bestCar) {
        carCtx.save();
        carCtx.translate(bestCar.x, bestCar.y);
        carCtx.rotate(-bestCar.angle);

        const pulse = 0.7 + 0.3 * Math.sin(t / 280);

        carCtx.beginPath();
        carCtx.arc(0, 0, 40, 0, Math.PI * 2);
        carCtx.strokeStyle = `rgba(16,185,129,${pulse})`;
        carCtx.lineWidth   = 4 * viewport.zoom;
        carCtx.stroke();

        carCtx.beginPath();
        carCtx.moveTo(0, -62);
        carCtx.lineTo(-14, -42);
        carCtx.lineTo(14, -42);
        carCtx.closePath();
        carCtx.fillStyle = `rgba(16,185,129,${pulse})`;
        carCtx.fill();

        carCtx.restore();
    }

    // Ağ, minimap ve grafik çizimleri
    networkCtx.lineDashOffset = -time / 50;
    if (bestCar && bestCar.brain) {
        Visualizer.drawNetwork(networkCtx, bestCar.brain);
    }

    miniMap.update(viewPoint, cars, bestCar, trafficMgr.cars);
    
    if (isFullMapOpen && fullMap) {
        fullMap.update(viewPoint, cars, bestCar, trafficMgr.cars);
    }

    learningGraph.draw(time);
    
    uiManager.updateHUD(generation, bestCar, aliveCars.length, allTimeBest);
    requestAnimationFrame(animate);
}

// Kısayollar
window.addEventListener("keydown", (e) => {
    // Eğer bir input veya textarea içindeyse (örn: Kayıt Yöneticisi), kısayolu yoksay
    const tag = e.target.tagName.toLowerCase();
    if (tag === "input" || tag === "textarea") return;

    if (e.key === "r" || e.key === "R") {
        if (confirm("Simülasyonu yeniden başlatmak istediğinize emin misiniz? Tüm anlık ilerleme kaybolacaktır.")) {
            window.location.reload();
        }
    }
});

animate();
