class Sensor{
    constructor(car){
        this.car=car;
        this.rayCount=13; // 11 ön + 2 arka
        this.rayLength=170;
        this.raySpread=Math.PI; // 180 derece (yarım ay)

        this.rays=[];
        this.readings=[];
    }

    update(roadBorders,traffic){
        this.#castRays();
        this.readings=[];
        for(let i=0;i<this.rays.length;i++){
            this.readings.push(
                this.#getReading(
                    this.rays[i],
                    roadBorders,
                    traffic
                )
            );
        }
    }

    #getReading(ray,roadBorders,traffic){
        let touches=[];

        for(let i=0;i<roadBorders.length;i++){
            const touch=getIntersection(
                ray[0],
                ray[1],
                roadBorders[i][0],
                roadBorders[i][1]
            );
            if(touch){
                touch.type = roadBorders[i].isLight ? "light" : "wall";
                touches.push(touch);
            }
        }

        for(let i=0;i<traffic.length;i++){
            const poly=traffic[i].polygon;
            for(let j=0;j<poly.length;j++){
                const value=getIntersection(
                    ray[0],
                    ray[1],
                    poly[j],
                    poly[(j+1)%poly.length]
                );
                if(value){
                    value.type = "car";
                    touches.push(value);
                }
            }
        }

        if(touches.length==0){
            return null;
        }else{
            const offsets=touches.map(e=>e.offset);
            const minOffset=Math.min(...offsets);
            return touches.find(e=>e.offset==minOffset);
        }
    }

    #castRays(){
        this.rays=[];
        
        // 1. Ön tarafı tarayan 11 adet sensör (180 derece genişliğinde)
        const frontRayCount = 11;
        const frontSpread = Math.PI; // 180 derece
        for(let i=0;i<frontRayCount;i++){
            const rayAngle=lerp(
                frontSpread/2,
                -frontSpread/2,
                frontRayCount==1?0.5:i/(frontRayCount-1)
            )+this.car.angle;

            const start={x:this.car.x, y:this.car.y};
            const end={
                x:this.car.x - Math.sin(rayAngle)*this.rayLength,
                y:this.car.y - Math.cos(rayAngle)*this.rayLength
            };
            this.rays.push([start,end]);
        }

        // 2. Arka kör noktaları tarayan 2 adet sensör (Geri sağ ve Geri sol çapraz)
        const rearAngles = [Math.PI * 0.8, -Math.PI * 0.8];
        for(let i=0;i<rearAngles.length;i++){
            const rayAngle = rearAngles[i] + this.car.angle;
            const start={x:this.car.x, y:this.car.y};
            const end={
                x:this.car.x - Math.sin(rayAngle)*this.rayLength,
                y:this.car.y - Math.cos(rayAngle)*this.rayLength
            };
            this.rays.push([start,end]);
        }
    }

    draw(ctx){
        ctx.save();
        ctx.globalCompositeOperation = "lighter";

        for(let i=0;i<this.rays.length;i++){
            let end=this.rays[i][1];
            
            // Varsayılan sensör ışını rengi (cyan)
            let coreColor = "rgba(6, 182, 212, 1)";
            let glowColor = "rgba(6, 182, 212, 0.3)";
            let hit = false;

            if(this.readings[i]){
                end=this.readings[i];
                hit = true;
                
                // Çarpılan nesneye göre lazer rengi değişir
                if (this.readings[i].type === "car") {
                    coreColor = "rgba(239, 68, 68, 1)"; // Kırmızı (Tehlike)
                    glowColor = "rgba(239, 68, 68, 0.4)";
                } else if (this.readings[i].type === "light") {
                    coreColor = "rgba(245, 158, 11, 1)"; // Turuncu
                    glowColor = "rgba(245, 158, 11, 0.4)";
                } else if (this.readings[i].type === "wall") {
                    coreColor = "rgba(234, 179, 8, 1)"; // Sarı
                    glowColor = "rgba(234, 179, 8, 0.4)";
                }
            }

            const start = this.rays[i][0];

            // Lazer glow katmanı
            ctx.beginPath();
            ctx.lineWidth = 5;
            ctx.strokeStyle = glowColor;
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();

            // Merkez ışın (başlangıçtan temas noktasına lineer degrade)
            const grad = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
            grad.addColorStop(0, "rgba(255, 255, 255, 0.0)");
            grad.addColorStop(0.5, coreColor);
            grad.addColorStop(1, "#fff");

            ctx.beginPath();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = grad;
            ctx.moveTo(start.x, start.y);
            ctx.lineTo(end.x, end.y);
            ctx.stroke();

            // Çarpışma noktası vurgusu
            if (hit) {
                ctx.beginPath();
                ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
                ctx.fillStyle = glowColor;
                ctx.fill();

                ctx.beginPath();
                ctx.arc(end.x, end.y, 2.5, 0, Math.PI * 2);
                ctx.fillStyle = "#fff";
                ctx.fill();
            }
        }
        ctx.restore();
    }        
}
