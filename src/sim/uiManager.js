/**
 * @file uiManager.js
 * @description HUD, Toast mesajları ve Arayüz Animasyonları yönetimi
 */

class UIManager {
    constructor() {
        this.toastTimer = null;
        this.isCameraAuto = true;
        this.isTrafficEnabled = true;
        this.presentationMode = false;
        
        this.initEventListeners();
    }

    initEventListeners() {
        const camBtn = document.getElementById("cameraToggleBtn");
        if (camBtn) camBtn.addEventListener("click", () => this.toggleCamera());

        const trafficBtn = document.getElementById("trafficToggleBtn");
        if (trafficBtn) trafficBtn.addEventListener("click", () => this.toggleTraffic());

        const hudBtn = document.getElementById("hudToggleBtn");
        if (hudBtn) hudBtn.addEventListener("click", () => this.toggleLeftPanel());

        // Tab events
        const tabBtns = document.querySelectorAll(".tab-btn");
        tabBtns.forEach(btn => {
            btn.addEventListener("click", (e) => {
                const target = e.target.id.replace("tab-", "");
                this.switchTab(target);
            });
        });
    }

    switchTab(name) {
        document.querySelectorAll(".tab-content").forEach((el) => el.classList.remove("active"));
        document.querySelectorAll(".tab-btn").forEach((el)     => el.classList.remove("active"));
        const content = document.getElementById("tab-content-" + name);
        const tab = document.getElementById("tab-" + name);
        
        if (content && tab) {
            content.classList.add("active");
            tab.classList.add("active");
        }
    }

    toggleCamera() {
        this.isCameraAuto = !this.isCameraAuto;
        const btn = document.getElementById("cameraToggleBtn");
        if (btn) {
            btn.innerHTML = this.isCameraAuto ? "🎥 Kamera: OTO" : "🎥 Kamera: SERBEST";
            this.isCameraAuto ? btn.classList.remove("danger") : btn.classList.add("danger");
        }
    }

    toggleTraffic() {
        this.isTrafficEnabled = !this.isTrafficEnabled;
        const btn = document.getElementById("trafficToggleBtn");
        if (btn) {
            btn.innerHTML = this.isTrafficEnabled ? "🚗 Trafik: AÇIK" : "🚗 Trafik: KAPALI";
            this.isTrafficEnabled ? btn.classList.remove("danger") : btn.classList.add("danger");
        }
    }

    toggleRightPanel() {
        const panel = document.getElementById("rightPanel");
        const btn = document.getElementById("rightToggleBtn");
        if (panel && btn) {
            panel.classList.toggle("collapsed");
            btn.innerHTML = panel.classList.contains("collapsed") ? "<" : ">";
            // Trigger window resize so the canvas resolution updates
            setTimeout(() => window.dispatchEvent(new Event("resize")), 400);
        }
    }

    toggleLeftPanel() {
        const panel = document.getElementById("hudLeftPanel");
        const btn = document.getElementById("hudToggleBtn");
        if (panel && btn) {
            panel.classList.toggle("collapsed");
            btn.innerHTML = panel.classList.contains("collapsed") ? ">" : "<";
        }
    }

    showToast(msg, isError = false) {
        const el = document.getElementById("toast");
        if (!el) return;
        el.textContent = msg;
        el.className   = "show" + (isError ? " error" : "");
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => { el.className = el.className.replace("show", ""); }, 3000);
    }

    updateHUD(generation, bestCar, aliveCount, allTimeBest) {
        const genEl = document.getElementById("genCount");
        if (genEl) genEl.innerText = generation;
        
        const bestEl = document.getElementById("bestScore");
        if (bestEl) bestEl.innerText = bestCar ? Math.floor(bestCar.fittness) : 0;
        
        const aliveEl = document.getElementById("aliveCount");
        if (aliveEl) aliveEl.innerText = aliveCount;
        
        const speedEl = document.getElementById("speedVal");
        if (speedEl) speedEl.innerText = bestCar ? (bestCar.speed * 10).toFixed(1) : "0.0";
    }

    togglePresentation() {
        const overlay = document.getElementById("presentationOverlay");
        if (overlay) {
            if (overlay.style.display === "flex") {
                overlay.style.display = "none";
            } else {
                overlay.style.display = "flex";
                const pGen = document.getElementById("presGen");
                const pBest = document.getElementById("presBest");
                const pAlive = document.getElementById("presAlive");
                
                if (pGen) pGen.innerText = document.getElementById("genCount")?.innerText || "1";
                if (pBest) pBest.innerText = document.getElementById("bestScore")?.innerText || "0";
                if (pAlive) pAlive.innerText = document.getElementById("aliveCount")?.innerText || "0";
            }
        }
    }

    renderSaveList() {
        const list = document.getElementById("saveList");
        if (!list) return;
        let saves = JSON.parse(localStorage.getItem("customSaves") || "{}");
        list.innerHTML = "";
        for (const [name, brain] of Object.entries(saves)) {
            const div = document.createElement("div");
            div.style = "display:flex; justify-content:space-between; align-items:center; background:rgba(255,255,255,0.1); padding:8px; border-radius:5px;";
            
            const nameSpan = document.createElement("span");
            nameSpan.innerText = name;
            
            const loadBtn = document.createElement("button");
            loadBtn.innerText = "Yükle";
            loadBtn.style = "padding:5px 10px; background:var(--primary); border:none; border-radius:4px; color:white; cursor:pointer;";
            loadBtn.onclick = () => {
                StorageManager.saveState(brain, 1, 0);
                window.location.reload();
            };
            
            const delBtn = document.createElement("button");
            delBtn.innerText = "Sil";
            delBtn.style = "padding:5px 10px; background:var(--danger); border:none; border-radius:4px; color:white; cursor:pointer; margin-left:5px;";
            delBtn.onclick = () => {
                delete saves[name];
                localStorage.setItem("customSaves", JSON.stringify(saves));
                this.renderSaveList();
            };
            
            const btnGroup = document.createElement("div");
            btnGroup.appendChild(loadBtn);
            btnGroup.appendChild(delBtn);
            
            div.appendChild(nameSpan);
            div.appendChild(btnGroup);
            list.appendChild(div);
        }
        if (Object.keys(saves).length === 0) {
            list.innerHTML = "<div style='color:gray;text-align:center;'>Henüz kayıt yok.</div>";
        }
    }
}

window.uiManager = new UIManager();
window.toggleRightPanel = () => window.uiManager.toggleRightPanel();
window.togglePresentation = () => window.uiManager.togglePresentation();

window.saveAndNotify = () => {
    if (typeof bestCar !== 'undefined' && bestCar && bestCar.brain) {
        StorageManager.saveState(bestCar.brain, typeof generation !== 'undefined' ? generation : 1, bestCar.fittness);
        window.uiManager.showToast("Beyin başarıyla kaydedildi!", false);
    } else {
        window.uiManager.showToast("Kaydedilecek beyin bulunamadı!", true);
    }
};

window.openSaveManager = () => {
    const modal = document.getElementById("saveManagerModal");
    if (modal) {
        modal.style.display = "flex";
        window.uiManager.renderSaveList();
    }
};

window.openResetConfirm = () => {
    const modal = document.getElementById("resetConfirmModal");
    if (modal) modal.style.display = "flex";
};

window.closeResetConfirm = () => {
    const modal = document.getElementById("resetConfirmModal");
    if (modal) modal.style.display = "none";
};

window.confirmReset = () => {
    StorageManager.clearState();
    window.location.reload();
};

window.saveAsBrain = () => {
    const input = document.getElementById("saveNameInput");
    const name = input ? input.value.trim() : "";
    if (!name) {
        window.uiManager.showToast("Lütfen bir kayıt adı girin!", true);
        return;
    }
    if (typeof bestCar !== 'undefined' && bestCar && bestCar.brain) {
        let saves = JSON.parse(localStorage.getItem("customSaves") || "{}");
        saves[name] = bestCar.brain;
        localStorage.setItem("customSaves", JSON.stringify(saves));
        window.uiManager.showToast(`'${name}' başarıyla kaydedildi!`, false);
        if (input) input.value = "";
        window.uiManager.renderSaveList();
    } else {
        window.uiManager.showToast("Kaydedilecek beyin bulunamadı!", true);
    }
};