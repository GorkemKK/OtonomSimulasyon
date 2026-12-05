class World {
   constructor(
      graph,
      roadWidth = 100,
      roadRoundness = 10,
      buildingWidth = 150,
      buildingMinLength = 150,
      spacing = 50,
      treeSize = 160
   ) {
      this.graph = graph;
      this.roadWidth = roadWidth;
      this.roadRoundness = roadRoundness;
      this.buildingWidth = buildingWidth;
      this.buildingMinLength = buildingMinLength;
      this.spacing = spacing;
      this.treeSize = treeSize;

      this.envelopes = [];
      this.roadBorders = [];
      this.buildings = [];
      this.trees = [];
      this.laneGuides = [];

      this.markings = [];

      this.cars = [];
      this.bestCar = null;

      this.frameCount = 0;

      this.generate();
   }

   static load(info){
      const world = new World(new Graph());
      world.graph = Graph.load(info.graph);
      world.roadWidth = info.roadWidth || 100;
      world.roadRoundness = info.roadRoundness || 10;
      world.buildingWidth = info.buildingWidth || 150;
      world.buildingMinLength = info.buildingMinLength || 150;
      world.spacing = info.spacing || 50;
      world.treeSize = info.treeSize || 160;
      world.envelopes = info.envelopes ? info.envelopes.map((e) => Envelope.load(e)) : [];
      world.roadBorders = info.roadBorders ? info.roadBorders.map((b) => new Segment(b.p1, b.p2)) : [];
      world.buildings = info.buildings ? info.buildings.map((e) => Building.load(e)) : [];
      world.trees = info.trees ? info.trees.map((t) => new Tree(t.center, info.treeSize)) : [];
      world.laneGuides = info.laneGuides ? info.laneGuides.map((g) => new Segment(g.p1, g.p2)) : [];
      world.markings = info.markings ? info.markings.map((m) => Marking.load(m)) : [];
      world.zoom = info.zoom || 1;
      world.offset = info.offset || null;
      
      // Eğer dosya sadece grafikten oluşuyorsa (envelopes boşsa), diğer her şeyi otomatik üret
      if (world.envelopes.length === 0) {
         world.generate();
      } else {
         // Kaydedilmiş harita yüklendiğinde kavşakları ve trafik ışıklarını yeniden hesapla
         world.intersections = world.#getIntersections();
         world.#initTrafficLights();
      }
      
      return world;
   }

   generate() {
      this.envelopes.length = 0;
      for (const seg of this.graph.segments) {
         this.envelopes.push(
            new Envelope(seg, this.roadWidth, this.roadRoundness)
         );
      }

      this.roadBorders = Polygon.union(this.envelopes.map((e) => e.poly));
      this.buildings = this.#generateBuildings();
      this.trees = this.#generateTrees();

      this.laneGuides.length = 0;
      this.laneGuides.push(...this.#generateLaneGuides());

      this.intersections = this.#getIntersections();
      this.#initTrafficLights();
   }

   #generateLaneGuides() {
      const tmpEnvelopes = [];
      for (const seg of this.graph.segments) {
         tmpEnvelopes.push(
            new Envelope(seg, this.roadWidth / 2, this.roadRoundness)
         );
      }
      const segments = Polygon.union(tmpEnvelopes.map((e) => e.poly));
      return segments;
   }

   #generateTrees() {
      const points = [
         ...this.roadBorders.map((s) => [s.p1, s.p2]).flat(),
         ...this.buildings.map((b) => b.base.points).flat(),
      ];
      const left = Math.min(...points.map((p) => p.x));
      const right = Math.max(...points.map((p) => p.x));
      const top = Math.min(...points.map((p) => p.y));
      const bottom = Math.max(...points.map((p) => p.y));

      const illegalPolys = [
         ...this.buildings.map((b) => b.base),
         ...this.envelopes.map((e) => e.poly),
      ];

      const trees = [];
      let tryCount = 0;
      while (tryCount < 100) {
         const p = new Point(
            lerp(left, right, Math.random()),
            lerp(bottom, top, Math.random())
         );

         // check if tree inside or nearby building / road
         let keep = true;
         for (const poly of illegalPolys) {
            if (
               poly.containsPoint(p) ||
               poly.distanceToPoint(p) < this.treeSize / 2
            ) {
               keep = false;
               break;
            }
         }

         // check if tree too close to other trees
         if (keep) {
            for (const tree of trees) {
               if (distance(tree.center, p) < this.treeSize) {
                  keep = false;
                  break;
               }
            }
         }

         // avoiding trees in the middle of nowhere
         if (keep) {
            let closeToSomething = false;
            for (const poly of illegalPolys) {
               if (poly.distanceToPoint(p) < this.treeSize * 2) {
                  closeToSomething = true;
                  break;
               }
            }
            keep = closeToSomething;
         }

         if (keep) {
            trees.push(new Tree(p, this.treeSize));
            tryCount = 0;
         }
         tryCount++;
      }
      return trees;
   }

   #generateBuildings() {
      const tmpEnvelopes = [];
      for (const seg of this.graph.segments) {
         tmpEnvelopes.push(
            new Envelope(
               seg,
               this.roadWidth + this.buildingWidth + this.spacing * 2,
               this.roadRoundness
            )
         );
      }

      const guides = Polygon.union(tmpEnvelopes.map((e) => e.poly));

      for (let i = 0; i < guides.length; i++) {
         const seg = guides[i];
         if (seg.length() < this.buildingMinLength) {
            guides.splice(i, 1);
            i--;
         }
      }

      const supports = [];
      for (let seg of guides) {
         const len = seg.length() + this.spacing;
         const buildingCount = Math.floor(
            len / (this.buildingMinLength + this.spacing)
         );
         const buildingLength = len / buildingCount - this.spacing;

         const dir = seg.directionVector();

         let q1 = seg.p1;
         let q2 = add(q1, scale(dir, buildingLength));
         supports.push(new Segment(q1, q2));

         for (let i = 2; i <= buildingCount; i++) {
            q1 = add(q2, scale(dir, this.spacing));
            q2 = add(q1, scale(dir, buildingLength));
            supports.push(new Segment(q1, q2));
         }
      }

      const bases = [];
      for (const seg of supports) {
         bases.push(new Envelope(seg, this.buildingWidth).poly);
      }

      const eps = 0.001;
      for (let i = 0; i < bases.length - 1; i++) {
         for (let j = i + 1; j < bases.length; j++) {
            if (
               bases[i].intersectsPoly(bases[j]) ||
               bases[i].distanceToPoly(bases[j]) < this.spacing - eps
            ) {
               bases.splice(j, 1);
               j--;
            }
         }
      }

      return bases.map((b) => new Building(b));
   }

   #getIntersections() {
      const subset = [];
      for (const point of this.graph.points) {
         let degree = 0;
         for (const seg of this.graph.segments) {
            if (seg.includes(point)) {
               degree++;
            }
         }

         if (degree > 2) {
            subset.push(point);
         }
      }
      return subset;
   }

   #initTrafficLights() {
      this.lights = this.markings.filter((m) => m instanceof Light);
      this.controlCenters = [];
      for (const light of this.lights) {
         const point = getNearestPoint(light.center, this.intersections);
         if (!point) {
            // Eğer haritada hiç kavşak yoksa veya çok uzaktaysa, ışığın kendi merkezini kontrol merkezi yap
            const controlCenter = new Point(light.center.x, light.center.y);
            controlCenter.lights = [light];
            this.controlCenters.push(controlCenter);
            continue;
         }
         let controlCenter = this.controlCenters.find((c) => c.equals(point));
         if (!controlCenter) {
            controlCenter = new Point(point.x, point.y);
            controlCenter.lights = [light];
            this.controlCenters.push(controlCenter);
         } else {
            controlCenter.lights.push(light);
         }
      }
   }

   #updateLights() {
      if (!this.controlCenters) return;

      const greenDuration = CONFIG.WORLD.LIGHTS.GREEN_DURATION,
         yellowDuration = CONFIG.WORLD.LIGHTS.YELLOW_DURATION,
         redDuration = CONFIG.WORLD.LIGHTS.RED_DURATION;
         
      const cycle = greenDuration + yellowDuration + redDuration;

      for (const center of this.controlCenters) {
         center.ticks = center.lights.length * cycle;
      }
      
      const tick = Math.floor(this.frameCount / 60);
      
      for (const center of this.controlCenters) {
         const cTick = tick % center.ticks;
         const activeIndex = Math.floor(cTick / cycle);
         const localTick = cTick % cycle;
         
         const activeState = 
            localTick < greenDuration ? "green" :
            localTick < greenDuration + yellowDuration ? "yellow" : "red";

         for (let i = 0; i < center.lights.length; i++) {
            if (i === activeIndex) {
               center.lights[i].state = activeState;
            } else {
               center.lights[i].state = "red";
            }
         }
      }
      this.frameCount++;
   }

   draw(ctx, viewPoint, showStartMarkings = true, renderRadius = 1000) {
      this.#updateLights();

      for (const env of this.envelopes) {
         env.draw(ctx, { fill: "#BBB", stroke: "#BBB", lineWidth: 15 });
      }
      for (const marking of this.markings) {
         if (!(marking instanceof Start) || showStartMarkings) {
            marking.draw(ctx);
         }
      }
      for (const seg of this.graph.segments) {
         seg.draw(ctx, { color: "white", width: 4, dash: [10, 10] });
      }
      for (const seg of this.roadBorders) {
         seg.draw(ctx, { color: "white", width: 4 });
      }

      ctx.globalAlpha = 0.2;
      for (const car of this.cars) {
         car.draw(ctx);
      }
      ctx.globalAlpha = 1;
      if(this.bestCar) {
         this.bestCar.draw(ctx, true);
      }

      const items = [...this.buildings, ...this.trees].filter(
         (i) => i.base.distanceToPoint(viewPoint) < renderRadius
      );
      items.sort(
         (a, b) =>
            b.base.distanceToPoint(viewPoint) -
            a.base.distanceToPoint(viewPoint)
      );
      for (const item of items) {
         item.draw(ctx, viewPoint);
      }
   }
}
