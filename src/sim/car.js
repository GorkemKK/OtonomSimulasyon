/**
 * @class Car
 * @description Otonom Araç modelini ve fizik motorunu temsil eder.
 */
class Car {
    /**
     * @param {number} x Başlangıç X konumu
     * @param {number} y Başlangıç Y konumu
     * @param {number} width Araç genişliği
     * @param {number} height Araç uzunluğu
     * @param {string} controlType "KEYS", "AI", veya "DUMMY"
     * @param {number} maxSpeed Maksimum hız limiti
     * @param {string} color Araç rengi
     */
    constructor(x,y,width,height,controlType,angle=0,maxSpeed=CONFIG.CAR.MAX_SPEED,color="blue"){
        this.x=x;
        this.y=y;
        this.width=width;
        this.height=height;

        this.speed=0;
        this.acceleration=0.2;
        this.maxSpeed=maxSpeed;
        this.friction=0.05;
        this.angle=angle;
        this.damaged=false;
        this._color=color;

        this.fittness = 0;

        this.useBrain=controlType=="AI";
        this.controlType = controlType;

        if(controlType!="DUMMY"){
            this.sensor=new Sensor(this);
            if (controlType === "TRAFFIC") {
                // Trafik araçları için hafif sensör (1-ray)
                this.sensor.rayCount = 1;
                this.sensor.rayLength = 100;
                this.sensor.raySpread = 0;
            } else {
                this.brainInputCount=(this.sensor.rayCount * 3) + 1; // 3 obj type per ray + 1 speed
                this.brainHiddenCount=24;
                this.brain=new NeuralNetwork(
                    [this.brainInputCount,this.brainHiddenCount,4]
                );
            }
        }
        this.controls=new Controls(controlType);

        this.img=new Image();
        this.img.src = window.location.pathname.includes('/sim/') ? "car.png" : "sim/car.png";

        this.mask=document.createElement("canvas");
        this.mask.width=width;
        this.mask.height=height;

        const maskCtx=this.mask.getContext("2d");
        this.img.onload=()=>{
            maskCtx.fillStyle=color;
            maskCtx.rect(0,0,this.width,this.height);
            maskCtx.fill();

            maskCtx.globalCompositeOperation="destination-atop";
            maskCtx.drawImage(this.img,0,0,this.width,this.height);
        }
    }

    update(roadBorders,traffic){
        if(!this.damaged){
            this.#move();
            this.fittness += this.speed;
            this.polygon=this.#createPolygon();
            this.damaged=this.#assessDamage(roadBorders,traffic);
        }
        if(this.sensor){
            this.sensor.update(roadBorders,traffic);
            
            if(this.useBrain && this.brain){
                const inputs=this.#getBrainInputs();
                const outputs=NeuralNetwork.feedForward(inputs,this.brain);

                this.controls.forward=outputs[0];
                this.controls.left=outputs[1];
                this.controls.right=outputs[2];
                this.controls.reverse=outputs[3];
            } else if (this.controlType === "TRAFFIC") {
                // Akıllı Trafik mantığı
                let obstacleProximity = 0;
                if (this.sensor.readings[0]) {
                    obstacleProximity = 1 - this.sensor.readings[0].offset;
                }
                
                if (obstacleProximity > 0.2 || this.damaged) {
                    this.controls.forward = false;
                    this.controls.reverse = true; // Fren yap
                } else {
                    this.controls.forward = true;
                    this.controls.reverse = false; // Devam et
                }
                this.controls.left = false;
                this.controls.right = false;
            }
        }
    }

    #getBrainInputs(){
        const inputs = [];
        for(let i=0;i<this.sensor.readings.length;i++){
            const s = this.sensor.readings[i];
            const offset = s == null ? 0 : 1 - s.offset;
            
            // Sensör çarpışma tipine göre 3 kanallı giriş vektörü oluştur
            const isWall = (s && s.type === "wall") ? offset : 0;
            const isCar = (s && s.type === "car") ? offset : 0;
            const isLight = (s && s.type === "light") ? offset : 0;
            
            inputs.push(isWall, isCar, isLight);
        }
        inputs.push(this.speed / this.maxSpeed);
        return inputs;
    }

    #assessDamage(roadBorders,traffic){
        for(let i=0;i<roadBorders.length;i++){
            if(polysIntersect(this.polygon,roadBorders[i])){
                return true;
            }
        }
        for(let i=0;i<traffic.length;i++){
            if(polysIntersect(this.polygon,traffic[i].polygon)){
                return true;
            }
        }
        return false;
    }

    #createPolygon(){
        const points=[];
        const rad=Math.hypot(this.width,this.height)/2;
        const alpha=Math.atan2(this.width,this.height);
        points.push({
            x:this.x-Math.sin(this.angle-alpha)*rad,
            y:this.y-Math.cos(this.angle-alpha)*rad
        });
        points.push({
            x:this.x-Math.sin(this.angle+alpha)*rad,
            y:this.y-Math.cos(this.angle+alpha)*rad
        });
        points.push({
            x:this.x-Math.sin(Math.PI+this.angle-alpha)*rad,
            y:this.y-Math.cos(Math.PI+this.angle-alpha)*rad
        });
        points.push({
            x:this.x-Math.sin(Math.PI+this.angle+alpha)*rad,
            y:this.y-Math.cos(Math.PI+this.angle+alpha)*rad
        });
        return points;
    }

    #move(){
        if(this.controls.forward){
            this.speed+=this.acceleration;
        }
        if(this.controls.reverse){
            this.speed-=this.acceleration;
        }

        if(this.speed>this.maxSpeed){
            this.speed=this.maxSpeed;
        }
        if(this.speed<-this.maxSpeed/2){
            this.speed=-this.maxSpeed/2;
        }

        if(this.speed>0){
            this.speed-=this.friction;
        }
        if(this.speed<0){
            this.speed+=this.friction;
        }
        if(Math.abs(this.speed)<this.friction){
            this.speed=0;
        }

        if(this.speed!=0){
            const flip=this.speed>0?1:-1;
            const steerRate = this.controlType === "TRAFFIC" ? 0.06 : 0.03;
            if(this.controls.left){
                this.angle+=steerRate*flip;
            }
            if(this.controls.right){
                this.angle-=steerRate*flip;
            }
        }

        this.x-=Math.sin(this.angle)*this.speed;
        this.y-=Math.cos(this.angle)*this.speed;
    }

    draw(ctx,drawSensor=false){
        if(this.sensor && drawSensor && this.useBrain){
            this.sensor.draw(ctx);
        }

        ctx.save();
        ctx.translate(this.x,this.y);
        ctx.rotate(-this.angle);
        if(!this.damaged){
            ctx.drawImage(this.mask,
                -this.width/2,
                -this.height/2,
                this.width,
                this.height);
            ctx.globalCompositeOperation="multiply";
        }
        ctx.drawImage(this.img,
            -this.width/2,
            -this.height/2,
            this.width,
            this.height);
        ctx.restore();

    }
}
