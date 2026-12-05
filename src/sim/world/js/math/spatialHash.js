class SpatialHash {
    constructor(cellSize = 250) {
        this.cellSize = cellSize;
        this.cells = new Map();
    }

    clear() {
        this.cells.clear();
    }

    insertSegment(segment) {
        // segment: [Point, Point]
        const minX = Math.min(segment[0].x, segment[1].x);
        const maxX = Math.max(segment[0].x, segment[1].x);
        const minY = Math.min(segment[0].y, segment[1].y);
        const maxY = Math.max(segment[0].y, segment[1].y);

        const startCx = Math.floor(minX / this.cellSize);
        const endCx = Math.floor(maxX / this.cellSize);
        const startCy = Math.floor(minY / this.cellSize);
        const endCy = Math.floor(maxY / this.cellSize);

        for (let cy = startCy; cy <= endCy; cy++) {
            for (let cx = startCx; cx <= endCx; cx++) {
                const key = `${cx},${cy}`;
                if (!this.cells.has(key)) {
                    this.cells.set(key, []);
                }
                this.cells.get(key).push(segment);
            }
        }
    }

    query(x, y, radius) {
        const minX = x - radius;
        const maxX = x + radius;
        const minY = y - radius;
        const maxY = y + radius;

        const startCx = Math.floor(minX / this.cellSize);
        const endCx = Math.floor(maxX / this.cellSize);
        const startCy = Math.floor(minY / this.cellSize);
        const endCy = Math.floor(maxY / this.cellSize);

        const found = new Set();
        for (let cy = startCy; cy <= endCy; cy++) {
            for (let cx = startCx; cx <= endCx; cx++) {
                const key = `${cx},${cy}`;
                const cell = this.cells.get(key);
                if (cell) {
                    for (const seg of cell) {
                        found.add(seg);
                    }
                }
            }
        }
        return Array.from(found);
    }
}
