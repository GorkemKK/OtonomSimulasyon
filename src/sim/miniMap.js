/**
 * MiniMap — Radar görünümlü minimap bileşeni
 *  - Yol grafı, yaşayan AI araçları ve trafik araçlarını çizer
 *  - Ölçek çizgisi ve kuzey göstergesi içerir
 */
class MiniMap {
    constructor(canvas, graph, size) {
        this.canvas = canvas;
        this.graph  = graph;
        this.size   = size;
        this.scaler = 0.05;   // dünya → minimap ölçeği

        canvas.width  = size;
        canvas.height = size;
        this.ctx = canvas.getContext("2d");
    }

    /**
     * @param {Point}  viewPoint   - Kamera merkezinin dünya koordinatı (= bestCar konumu)
     * @param {Car[]}  cars        - AI araçları (yaşayan)
     * @param {Car}    bestCar     - En iyi araba (öne çıkar)
     * @param {Car[]}  traffic     - Trafik araçları
     */
    update(viewPoint, cars = [], bestCar = null, traffic = []) {
        const ctx     = this.ctx;
        const size    = this.size;
        const scaler  = this.scaler;
        const cx      = size / 2;
        const cy      = size / 2;

        // Arka plan
        ctx.clearRect(0, 0, size, size);

        // Yuvarlak clip mask
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
        ctx.clip();

        // Koyu arka plan
        ctx.fillStyle = "#0a1628";
        ctx.fillRect(0, 0, size, size);

        // Izgara çizgileri (çok ince)
        ctx.strokeStyle = "rgba(255,255,255,0.04)";
        ctx.lineWidth   = 0.5;
        const gridStep  = size / 8;
        for (let i = 0; i <= 8; i++) {
            ctx.beginPath(); ctx.moveTo(i * gridStep, 0); ctx.lineTo(i * gridStep, size); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, i * gridStep); ctx.lineTo(size, i * gridStep); ctx.stroke();
        }

        // Dünya koordinat sistemi (viewPoint merkezli)
        const scaledVP = scale(viewPoint, -scaler);
        ctx.save();
        ctx.translate(scaledVP.x + cx, scaledVP.y + cy);
        ctx.scale(scaler, scaler);

        // Yol segmentleri
        for (const seg of this.graph.segments) {
            seg.draw(ctx, { width: 12 / scaler, color: "#334155" });
            seg.draw(ctx, { width: 6  / scaler, color: "#475569" });
        }

        // Trafik araçları
        for (const car of traffic) {
            if (!car.polygon) continue;
            this._drawCarDot(ctx, car.x, car.y, car.angle, 12, car._color || "#f59e0b", false);
        }

        // AI araçları (yaşayan, bestCar hariç)
        for (const car of cars) {
            if (car === bestCar || car.damaged) continue;
            this._drawCarDot(ctx, car.x, car.y, car.angle, 10, "rgba(148,163,184,0.6)", false);
        }

        ctx.restore(); // dünya koordinat sistemi bitti

        // Merkezdeki araç (bestCar)
        if (bestCar) {
            this._drawBestCar(ctx, cx, cy, bestCar.angle);
        } else {
            // Basit merkez noktası
            ctx.beginPath();
            ctx.arc(cx, cy, 5, 0, Math.PI * 2);
            ctx.fillStyle = "#10b981";
            ctx.fill();
        }

        ctx.restore(); // clip mask bitti

        // Çerçeve
        ctx.beginPath();
        ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(16,185,129,0.5)";
        ctx.lineWidth   = 2;
        ctx.stroke();

        // Kuzey işareti
        ctx.save();
        ctx.font         = "bold 10px Inter, sans-serif";
        ctx.fillStyle    = "rgba(148,163,184,0.7)";
        ctx.textAlign    = "center";
        ctx.textBaseline = "top";
        ctx.fillText("N", cx, 6);
        ctx.restore();

        // Ölçek çizgisi
        const scaleBarWorld = 200;             // 200 dünya birimi
        const scaleBarPx    = scaleBarWorld * scaler;
        const barX = cx - scaleBarPx / 2;
        const barY = size - 14;
        ctx.strokeStyle = "rgba(148,163,184,0.6)";
        ctx.lineWidth   = 1.5;
        ctx.beginPath(); ctx.moveTo(barX, barY); ctx.lineTo(barX + scaleBarPx, barY); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(barX, barY - 3); ctx.lineTo(barX, barY + 3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(barX + scaleBarPx, barY - 3); ctx.lineTo(barX + scaleBarPx, barY + 3); ctx.stroke();
        ctx.font         = "9px Inter, sans-serif";
        ctx.fillStyle    = "rgba(148,163,184,0.6)";
        ctx.textAlign    = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText("200m", cx, barY - 1);
    }

    /** Trafik/AI araç noktası — dünya koordinatlarında çizilir */
    _drawCarDot(ctx, x, y, ang, r, color, glow = false) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-ang);

        if (glow) {
            ctx.shadowColor = color;
            ctx.shadowBlur  = 20;
        }

        // Yön üçgeni
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(-r * 0.6, r * 0.7);
        ctx.lineTo(r  * 0.6, r * 0.7);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
    }

    /** En iyi araba — minimap merkezinde sabit, yön gösterir (ekran koordinatı) */
    _drawBestCar(ctx, cx, cy, angle) {
        const r = 7;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-angle);

        // Parlayan halka
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(16,185,129,0.4)";
        ctx.lineWidth   = 2;
        ctx.stroke();

        // Araba gövdesi (mavi üçgen)
        ctx.shadowColor = "#10b981";
        ctx.shadowBlur  = 12;
        ctx.beginPath();
        ctx.moveTo(0, -(r + 1));
        ctx.lineTo(-r * 0.65, r * 0.8);
        ctx.lineTo( r * 0.65, r * 0.8);
        ctx.closePath();
        ctx.fillStyle = "#60a5fa";
        ctx.fill();

        ctx.restore();
    }
}
