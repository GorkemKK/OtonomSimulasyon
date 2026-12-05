/**
 * TrafficManager
 *
 * Öncelik:
 * - Graph üzerinde bir rota kur
 * - Aynı ve karşı yönde araçları bu rota üzerinde şerit takibine sok
 * - Rota kurulamazsa eski sabit dummy davranışına dön
 */
class TrafficManager {
    constructor(world, count = 8) {
        this.world = world;
        this.count = count;
        this.cars = [];
        this.trafficLights = this.world.markings.filter((marking) => marking instanceof Light);
        this.routes = this.#buildRoutes();
        this._spawn();
    }

    _spawn() {
        this.cars = [];

        if (!this.routes) {
            // Rota bulunamazsa (harita bağlantısız/kırıksa) arabaları doğurma
            return;
        }

        const sameRouteLength = this.#getRouteLength(this.routes.same);
        const oppRouteLength = this.#getRouteLength(this.routes.opposite);

        const maxSame = Math.floor(sameRouteLength / 250);
        const maxOpp = Math.floor(oppRouteLength / 250);

        // Varsayılan sayılar
        let sameCount = Math.max(1, Math.ceil(this.count * 0.625));
        let oppositeCount = Math.max(0, this.count - sameCount);

        // Harita kısaysa (yeni yapılıyorsa) arabaların üst üste yığılmasını engelle
        sameCount = Math.min(sameCount, maxSame);
        oppositeCount = Math.min(oppositeCount, maxOpp);
        const laneOffset = (this.world.roadWidth || 100) * 0.22;

        const sameColors = ["#e74c3c", "#e67e22", "#3b82f6", "#8b5cf6", "#ec4899"];
        const oppositeColors = ["#10b981", "#06b6d4", "#f59e0b", "#22c55e"];
        
        const speedMult = parseFloat(localStorage.getItem("trafficSpeed")) || 1.0;
        const sameSpeeds = [1.8, 2.0, 1.6, 2.1, 1.7].map(s => s * speedMult);
        const oppositeSpeeds = [1.9, 1.7, 2.0, 1.8].map(s => s * speedMult);

        for (let i = 0; i < sameCount; i++) {
            this.cars.push(
                this.#createRouteCar({
                    routePoints: this.routes.same,
                    laneOffset,
                    color: sameColors[i % sameColors.length],
                    speed: sameSpeeds[i % sameSpeeds.length],
                    spawnDistance: 220 + i * 250,
                })
            );
        }

        for (let i = 0; i < oppositeCount; i++) {
            this.cars.push(
                this.#createRouteCar({
                    routePoints: this.routes.opposite,
                    laneOffset,
                    color: oppositeColors[i % oppositeColors.length],
                    speed: oppositeSpeeds[i % oppositeSpeeds.length],
                    spawnDistance: 260 + i * 320,
                })
            );
        }
    }

    #buildRoutes() {
        const starts = this.world.markings.filter((m) => m instanceof Start);
        let startPoint = null;

        if (starts.length > 0) {
            startPoint = getNearestPoint(starts[0].center, this.world.graph.points);
        }

        if (!startPoint && this.world.graph.points.length > 0) {
            // Pick a random point if no Start exists
            startPoint = this.world.graph.points[0];
        }

        if (!startPoint || this.world.graph.points.length < 2) {
            return null;
        }

        const targets = this.world.markings.filter((m) => m instanceof Target);
        let destination = null;

        if (targets.length > 0) {
            destination = getNearestPoint(targets[0].center, this.world.graph.points);
        }

        if (!destination) {
            destination = this.world.graph.points
                .filter((point) => !point.equals(startPoint))
                .sort((a, b) => distance(startPoint, b) - distance(startPoint, a))[0];
        }

        if (!destination) {
            return null;
        }

        const sameRoute = this.#shortestPath(startPoint, destination);
        if (!sameRoute || sameRoute.length < 2) {
            return null;
        }

        return {
            same: sameRoute,
            opposite: [...sameRoute].reverse(),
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
        let current = goal;
        while (current !== start) {
            current = prev.get(current);
            if (!current) return null;
            path.push(current);
        }
        path.reverse();
        return path;
    }

    #createRouteCar({ routePoints, laneOffset, color, speed, spawnDistance }) {
        const car = new Car(0, 0, 30, 50, "TRAFFIC", 0, speed, color);
        car._color = color;
        car._trafficState = {
            routePoints,
            routeLength: this.#getRouteLength(routePoints),
            laneOffset,
            baseSpeed: speed,
            spawnDistance,
            targetIndex: 1,
        };

        this.#respawnCar(car, spawnDistance);
        return car;
    }

    #getRouteLength(routePoints) {
        let total = 0;
        for (let i = 1; i < routePoints.length; i++) {
            total += distance(routePoints[i - 1], routePoints[i]);
        }
        return total;
    }

    #respawnCar(car, spawnDistance = null) {
        const state = car._trafficState;
        if (!state) return;

        const routeDistance = spawnDistance ?? state.spawnDistance;
        const placement = this.#getRoutePlacement(
            state.routePoints,
            state.routeLength,
            routeDistance,
            state.laneOffset
        );

        if (!placement) {
            car.damaged = true;
            return;
        }

        car.x = placement.point.x;
        car.y = placement.point.y;
        car.angle = placement.angle;
        car.speed = state.baseSpeed * 0.75;
        car.damaged = false;
        car.polygon = null;

        car.controls.forward = true;
        car.controls.reverse = false;
        car.controls.left = false;
        car.controls.right = false;

        state.targetIndex = placement.targetIndex;
    }

    #getRoutePlacement(routePoints, routeLength, distanceAlongRoute, laneOffset) {
        if (!routePoints || routePoints.length < 2 || routeLength <= 0) {
            return null;
        }

        let remaining = distanceAlongRoute % routeLength;
        for (let i = 1; i < routePoints.length; i++) {
            const p1 = routePoints[i - 1];
            const p2 = routePoints[i];
            const segLength = distance(p1, p2);

            if (remaining <= segLength || i === routePoints.length - 1) {
                const t = segLength > 0 ? Math.max(0, Math.min(1, remaining / segLength)) : 0;
                return this.#getSegmentPlacement(p1, p2, t, laneOffset, i);
            }

            remaining -= segLength;
        }

        return null;
    }

    #getSegmentPlacement(p1, p2, t, laneOffset, targetIndex) {
        const dir = normalize(subtract(p2, p1));
        const perp = perpendicular(dir);
        const centerPoint = lerp2D(p1, p2, t);
        const lanePoint = add(centerPoint, scale(perp, laneOffset));

        return {
            point: lanePoint,
            angle: Math.atan2(-dir.x, -dir.y),
            targetIndex,
        };
    }

    #getLaneTarget(routePoints, targetIndex, laneOffset) {
        if (targetIndex <= 0 || targetIndex >= routePoints.length) {
            return null;
        }

        const p1 = routePoints[targetIndex - 1];
        const p2 = routePoints[targetIndex];
        return this.#getSegmentPlacement(p1, p2, 1, laneOffset, targetIndex).point;
    }

    #findBlockingLight(car, state) {
        if (!this.trafficLights.length) {
            return null;
        }

        const maxLookAheadSegments = 2;
        const roadWidth = this.world.roadWidth || 100;
        let best = null;

        for (let segIndex = state.targetIndex; segIndex < state.routePoints.length; segIndex++) {
            if (segIndex >= state.targetIndex + maxLookAheadSegments) break;

            const p1 = state.routePoints[segIndex - 1];
            const p2 = state.routePoints[segIndex];
            const seg = new Segment(p1, p2);
            const routeDir = normalize(subtract(p2, p1));

            for (const light of this.trafficLights) {
                if (light.state === "green" || light.state === "off") continue;
                if (seg.distanceToPoint(light.center) > roadWidth * 0.35) continue;
                if (dot(routeDir, normalize(light.directionVector)) < 0.6) continue;

                const along = dot(subtract(light.center, car), routeDir);
                if (along <= 0 || along > 150) continue;

                if (!best || along < best.distance) {
                    best = {
                        light,
                        distance: along,
                        stopPoint: add(light.center, scale(routeDir, -26)),
                    };
                }
            }
        }

        return best;
    }

    #findLeadCar(car, state) {
        const roadWidth = this.world.roadWidth || 100;
        const nextIndex = Math.min(state.targetIndex, state.routePoints.length - 1);
        const prevIndex = Math.max(0, nextIndex - 1);
        const routeDir = normalize(subtract(state.routePoints[nextIndex], state.routePoints[prevIndex]));
        let best = null;

        for (const other of this.cars) {
            if (other === car || other.damaged || !other.polygon) continue;
            if (!other._trafficState) continue;
            if (other._trafficState.routePoints !== state.routePoints) continue;

            const delta = subtract(other, car);
            const along = dot(delta, routeDir);
            if (along <= 0 || along > 110) continue;

            const lateral = Math.abs(routeDir.x * delta.y - routeDir.y * delta.x);
            if (lateral > roadWidth * 0.2) continue;

            if (!best || along < best.distance) {
                best = {
                    car: other,
                    distance: along,
                    stopPoint: add(new Point(other.x, other.y), scale(routeDir, -34)),
                };
            }
        }

        return best;
    }

    #driveRouteCar(car, roadBorders) {
        const state = car._trafficState;
        if (!state) {
            car.update(roadBorders, []);
            return;
        }

        if (car.damaged) {
            // Eğer doğduğu yerde hasar gördüyse (kötü bir noktaya denk geldiyse) doğma noktasını ilerlet
            state.spawnDistance = (state.spawnDistance + 50) % state.routeLength;
            this.#respawnCar(car);
        }

        let target = this.#getLaneTarget(state.routePoints, state.targetIndex, state.laneOffset);
        while (target && distance(car, target) < 36) {
            state.targetIndex++;
            if (state.targetIndex >= state.routePoints.length) {
                state.spawnDistance = 0; // Başa dön
                this.#respawnCar(car);
                target = this.#getLaneTarget(state.routePoints, state.targetIndex, state.laneOffset);
                break;
            }
            target = this.#getLaneTarget(state.routePoints, state.targetIndex, state.laneOffset);
        }

        if (!target) {
            state.spawnDistance = 0; // Başa dön
            this.#respawnCar(car);
            target = this.#getLaneTarget(state.routePoints, state.targetIndex, state.laneOffset);
        }

        const blockingLight = this.#findBlockingLight(car, state);
        const leadCar = this.#findLeadCar(car, state);
        const blocker = !blockingLight
            ? leadCar
            : (!leadCar || blockingLight.distance <= leadCar.distance ? blockingLight : leadCar);

        if (blocker) {
            target = blocker.stopPoint;
        }

        this.#applySteering(car, target, blocker);
        car.update(roadBorders, []);

        if (car.damaged) {
            state.spawnDistance = (state.spawnDistance + 50) % state.routeLength;
            this.#respawnCar(car);
        }
    }

    #applySteering(car, target, blockingLight = null) {
        if (!target) {
            car.controls.left = false;
            car.controls.right = false;
            car.controls.forward = true;
            car.controls.reverse = false;
            return;
        }

        const desired = normalize(subtract(target, car));
        const forward = new Point(-Math.sin(car.angle), -Math.cos(car.angle));
        const cross = forward.x * desired.y - forward.y * desired.x;
        const alignment = dot(forward, desired);
        const signedAngle = Math.atan2(cross, alignment);

        car.controls.left = signedAngle < -0.08;
        car.controls.right = signedAngle > 0.08;

        if (!blockingLight) {
            car.controls.forward = true;
            car.controls.reverse = false;
            return;
        }

        const shouldBrakeHard = blockingLight.distance < 48 && car.speed > 0.45;
        const shouldCoast = blockingLight.distance < 95;

        car.controls.forward = !shouldCoast;
        car.controls.reverse = shouldBrakeHard;
    }

    update(roadBorders) {
        for (const car of this.cars) {
            this.#driveRouteCar(car, roadBorders);
        }
    }

    draw(ctx) {
        for (const car of this.cars) {
            car.draw(ctx);
        }
    }

    get activeCars() {
        return this.cars.filter((car) => car.polygon != null);
    }

    reset() {
        this._spawn();
    }
}
