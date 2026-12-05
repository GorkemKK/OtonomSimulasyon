/**
 * LearningGraph — Her neslin en iyi skorunu Canvas üzerinde çizen canlı grafik.
 * Nesil geçişlerinde otomatik güncellenir.
 * Canvas 2D API kullanır, sıfır bağımlılık.
 */
class LearningGraph {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {object} opts
     */
    constructor(canvas, opts = {}) {
        this.canvas  = canvas;
        this.ctx     = canvas.getContext("2d");
        this.history = [];  // [{gen, score}]

        this.bgColor     = opts.bgColor     || "#0f172a";
        this.lineColor   = opts.lineColor   || "#3b82f6";
        this.dotColor    = opts.dotColor    || "#60a5fa";
        this.labelColor  = opts.labelColor  || "#94a3b8";
        this.accentColor = opts.accentColor || "#f59e0b";

        this.padL = 42;
        this.padR = 14;
        this.padT = 18;
        this.padB = 30;

        this.loadHistory();
    }

    loadHistory() {
        try {
            const saved = localStorage.getItem("learningHistory");
            if (saved) {
                this.history = JSON.parse(saved);
            }
        } catch (e) {
            this.history = [];
        }
    }

    saveHistory() {
        localStorage.setItem("learningHistory", JSON.stringify(this.history));
    }

    clear() {
        this.history = [];
        localStorage.removeItem("learningHistory");
        this.draw();
    }

    /** Yeni nesil tamamlandığında çağrılır */
    record(generation, score) {
        this.history.push({ gen: generation, score: Math.floor(score) });
        this.saveHistory();
        this.draw();
    }

    draw() {
        const { canvas, ctx, history } = this;
        const W = canvas.width;
        const H = canvas.height;

        ctx.clearRect(0, 0, W, H);

        // Arka plan
        ctx.fillStyle = this.bgColor;
        ctx.fillRect(0, 0, W, H);

        if (history.length < 2) {
            // Veri yok mesajı
            ctx.fillStyle = this.labelColor;
            ctx.font = "11px 'Segoe UI', sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("Nesil tamamlanınca grafik çizilir", W / 2, H / 2);
            return;
        }

        const maxScore = Math.max(...history.map((h) => h.score), 1);
        const minScore = 0;
        const pL = this.padL, pR = this.padR;
        const pT = this.padT, pB = this.padB;
        const gW = W - pL - pR;
        const gH = H - pT - pB;

        // Grid yatay çizgiler
        const gridLines = 4;
        ctx.strokeStyle = "rgba(148,163,184,0.12)";
        ctx.lineWidth   = 1;
        for (let i = 0; i <= gridLines; i++) {
            const y = pT + (gH / gridLines) * i;
            ctx.beginPath();
            ctx.moveTo(pL, y);
            ctx.lineTo(W - pR, y);
            ctx.stroke();

            // Y ekseni etiketleri
            const val = Math.floor(maxScore - (maxScore / gridLines) * i);
            ctx.fillStyle   = this.labelColor;
            ctx.font        = "10px 'Segoe UI', sans-serif";
            ctx.textAlign   = "right";
            ctx.fillText(val, pL - 4, y + 3);
        }

        // Nokta koordinatlarını hesapla
        const pts = history.map((h, i) => ({
            x: pL + (i / (history.length - 1)) * gW,
            y: pT + (1 - (h.score - minScore) / (maxScore - minScore)) * gH,
        }));

        // Alan dolgusu (gradient)
        const grad = ctx.createLinearGradient(0, pT, 0, pT + gH);
        grad.addColorStop(0, "rgba(59,130,246,0.35)");
        grad.addColorStop(1, "rgba(59,130,246,0.02)");
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pT + gH);
        for (const p of pts) ctx.lineTo(p.x, p.y);
        ctx.lineTo(pts[pts.length - 1].x, pT + gH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Çizgi
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (const p of pts) ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = this.lineColor;
        ctx.lineWidth   = 2.5;
        ctx.lineJoin    = "round";
        ctx.stroke();

        // Son nokta vurgusu
        const last = pts[pts.length - 1];
        ctx.beginPath();
        ctx.arc(last.x, last.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = this.accentColor;
        ctx.fill();

        // X ekseni: Nesil etiketleri (en fazla 6 tane)
        const step = Math.max(1, Math.floor(history.length / 6));
        ctx.fillStyle = this.labelColor;
        ctx.font      = "10px 'Segoe UI', sans-serif";
        ctx.textAlign = "center";
        for (let i = 0; i < history.length; i += step) {
            const p = pts[i];
            ctx.fillText("G" + history[i].gen, p.x, H - 6);
        }

        // Son nesil skoru
        const lastH = history[history.length - 1];
        ctx.fillStyle = this.accentColor;
        ctx.font      = "bold 11px 'Segoe UI', sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("▲ " + lastH.score, W - pR, last.y - 8);
    }

    /** Canvas'ı yeniden boyutlandır */
    resize(w, h) {
        this.canvas.width  = w;
        this.canvas.height = h;
        this.draw();
    }
}
