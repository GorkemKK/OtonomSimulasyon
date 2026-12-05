/**
 * FitnessSystem
 *
 * `start` ve `target` işaretleri varsa:
 * - graph üzerinde en kısa rota çıkarılır
 * - fitness, rota üzerindeki net ilerlemeye göre verilir
 * - hedefe ulaşınca büyük bonus verilir
 *
 * `target` yoksa:
 * - eski checkpoint sistemi fallback olarak çalışır
 */
class FitnessSystem {
    static CHECKPOINT_RADIUS = 90;
    static CHECKPOINT_BONUS  = 500;

    static CENTER_BONUS   = 0.5;
    static EDGE_PENALTY   = 0.2;
    static WALL_PENALTY   = 0.4;
    static WALL_THRESHOLD = 0.25;

    static PROGRESS_BONUS_SCALE = 2.5;
    static BACKTRACK_PENALTY    = 0.35;
    static ROUTE_LOSS_PENALTY   = 1.2;
    static ROUTE_SNAP_DISTANCE  = 90;
    static GOAL_RADIUS          = 70;
    static GOAL_BONUS           = 5000;

    constructor(world, carCount) {
        this.world = world;
        this.checkpoints = world.graph.points.map((p) => ({ x: p.x, y: p.y }));

        const route = this.#buildRoute();
        this.route = route ? route : null;

        this.reset(carCount);
    }

    reset(carCount) {
        this.visited = Array.from({ length: carCount }, () => new Set());
        this.bestProgress = Array.from({ length: carCount }, () => 0);
        this.goalReached = Array.from({ length: carCount }, () => false);
    }

    update(cars) {
        for (let i = 0; i < cars.length; i++) {
            const car = cars[i];
            if (car.damaged) continue;

            this.#applyLaneFitness(car);

            if (this.route) {
                this.#applyRouteFitness(car, i);
            } else {
                this.#applyCheckpointFitness(car, i);
            }
        }
    }

    draw(ctx, cars, bestIdx = 0) {
        if (this.route) {
            this.#drawRoute(ctx, cars, bestIdx);
            return;
        }
        
        // Serbest dolaşım modunda checkpoint çizimi kapalı
    }

    #applyLaneFitness(car) {
        const r = car.sensor?.readings;
        if (!r || r.length < car.sensor.rayCount) return;

        const leftOff  = r[0] ? r[0].offset : 1.0;
        const rightOff = r[car.sensor.rayCount - 1] ? r[car.sensor.rayCount - 1].offset : 1.0;
        const frontIndex = Math.floor(car.sensor.rayCount / 2);
        const frontOff = r[frontIndex] ? r[frontIndex].offset : 1.0;
        const imbalance = Math.abs(leftOff - rightOff);

        // Hızlı gidip yolda (merkezde) kalırsa çok daha fazla puan alır
        const centerBonus = (0.5 - imbalance) * 1.5; // max ~0.75
        if (centerBonus > 0) {
            car.fittness += centerBonus * Math.max(0.1, car.speed);
        } else {
            car.fittness -= FitnessSystem.EDGE_PENALTY;
        }

        if (frontOff < FitnessSystem.WALL_THRESHOLD) {
            car.fittness -= FitnessSystem.WALL_PENALTY;
        }

        if (car.controls.left || car.controls.right) {
            car.fittness -= 0.05;
        }
    }

    #applyCheckpointFitness(car, carIndex) {
        for (let j = 0; j < this.checkpoints.length; j++) {
            if (this.visited[carIndex].has(j)) continue;

            const cp = this.checkpoints[j];
            const dist = Math.hypot(car.x - cp.x, car.y - cp.y);
            if (dist < FitnessSystem.CHECKPOINT_RADIUS) {
                this.visited[carIndex].add(j);
                car.fittness += FitnessSystem.CHECKPOINT_BONUS;
            }
        }
    }

    #applyRouteFitness(car, carIndex) {
        const progressInfo = this.#getRouteProgress(car);
        if (!progressInfo) {
            car.fittness -= FitnessSystem.ROUTE_LOSS_PENALTY;
            return;
        }

        const delta = progressInfo.progress - this.bestProgress[carIndex];
        if (delta > 0) {
            this.bestProgress[carIndex] = progressInfo.progress;
            car.fittness += delta * FitnessSystem.PROGRESS_BONUS_SCALE;
        } else if (delta < -5) {
            car.fittness -= FitnessSystem.BACKTRACK_PENALTY;
        }

        if (!this.goalReached[carIndex] && progressInfo.distToTarget < FitnessSystem.GOAL_RADIUS) {
            this.goalReached[carIndex] = true;
            car.fittness += FitnessSystem.GOAL_BONUS;
        }
    }

    #buildRoute() {
        const starts = this.world.markings.filter((m) => m instanceof Start);
        const targets = this.world.markings.filter((m) => m instanceof Target);
        if (starts.length === 0 || targets.length === 0) {
            return null;
        }

        const startPoint = getNearestPoint(starts[0].center, this.world.graph.points);
        const targetPoint = getNearestPoint(targets[0].center, this.world.graph.points);
        if (!startPoint || !targetPoint) {
            return null;
        }

        const pointPath = this.#shortestPath(startPoint, targetPoint);
        if (!pointPath || pointPath.length < 2) {
            return null;
        }

        const segments = [];
        const cumulative = [0];
        let totalLength = 0;

        for (let i = 1; i < pointPath.length; i++) {
            const seg = new Segment(pointPath[i - 1], pointPath[i]);
            segments.push(seg);
            totalLength += seg.length();
            cumulative.push(totalLength);
        }

        return {
            startMarking: starts[0],
            targetMarking: targets[0],
            points: pointPath,
            segments,
            cumulative,
            totalLength,
        };
    }

    #shortestPath(start, goal) {
        const points = this.world.graph.points;
        const segments = this.world.graph.segments;

        const dist = new Map();
        const prev = new Map();
        const unvisited = new Set(points);

        for (const point of points) {
            dist.set(point, Number.POSITIVE_INFINITY);
        }
        dist.set(start, 0);

        while (unvisited.size > 0) {
            let current = null;
            let bestDist = Number.POSITIVE_INFINITY;

            for (const point of unvisited) {
                const pointDist = dist.get(point);
                if (pointDist < bestDist) {
                    bestDist = pointDist;
                    current = point;
                }
            }

            if (!current || current === goal) {
                break;
            }

            unvisited.delete(current);

            for (const seg of segments) {
                if (!seg.includes(current)) continue;

                const neighbor = seg.p1.equals(current) ? seg.p2 : seg.p1;
                if (!unvisited.has(neighbor)) continue;

                const alt = dist.get(current) + seg.length();
                if (alt < dist.get(neighbor)) {
                    dist.set(neighbor, alt);
                    prev.set(neighbor, current);
                }
            }
        }

        if (start !== goal && !prev.has(goal)) {
            return null;
        }

        const path = [goal];
        let cur = goal;
        while (cur !== start) {
            cur = prev.get(cur);
            if (!cur) return null;
            path.push(cur);
        }
        path.reverse();
        return path;
    }

    #getRouteProgress(car) {
        let best = null;

        for (let i = 0; i < this.route.segments.length; i++) {
            const seg = this.route.segments[i];
            const proj = seg.projectPoint(car);
            const clampedOffset = Math.max(0, Math.min(1, proj.offset));
            const pointOnSeg = lerp2D(seg.p1, seg.p2, clampedOffset);
            const distToSeg = distance(car, pointOnSeg);

            if (distToSeg > FitnessSystem.ROUTE_SNAP_DISTANCE) continue;

            const progress = this.route.cumulative[i] + seg.length() * clampedOffset;
            if (!best || distToSeg < best.distToSeg) {
                best = {
                    progress,
                    distToSeg,
                    distToTarget: distance(car, this.route.targetMarking.center),
                    pointOnSeg,
                };
            }
        }

        return best;
    }

    #drawRoute(ctx, cars, bestIdx) {
        for (const seg of this.route.segments) {
            seg.draw(ctx, { color: "rgba(59,130,246,0.35)", width: 8 });
            seg.draw(ctx, { color: "rgba(96,165,250,0.8)", width: 3, dash: [14, 10] });
        }

        const bestCar = cars[bestIdx];
        const progressInfo = bestCar ? this.#getRouteProgress(bestCar) : null;
        if (progressInfo) {
            ctx.beginPath();
            ctx.arc(progressInfo.pointOnSeg.x, progressInfo.pointOnSeg.y, 10, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(56,189,248,0.9)";
            ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(
            this.route.targetMarking.center.x,
            this.route.targetMarking.center.y,
            FitnessSystem.GOAL_RADIUS,
            0,
            Math.PI * 2
        );
        ctx.strokeStyle = "rgba(239,68,68,0.45)";
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
    }
}
