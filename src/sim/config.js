/**
 * @file config.js
 * @description Merkezi Oyun ve Yapay Zeka Motoru Ayarları (Configuration)
 */

const CONFIG = {
    // Fizik ve Araç Ayarları
    CAR: {
        WIDTH: 30,
        HEIGHT: 50,
        MAX_SPEED: 3,
        FRICTION: 0.05,
        ACCELERATION: 0.2
    },

    // Yapay Zeka (Sensör ve Beyin)
    AI: {
        SENSOR: {
            RAY_COUNT: 13,
            RAY_LENGTH: 170,
            RAY_SPREAD: Math.PI,
            REAR_ANGLES: [Math.PI * 0.8, -Math.PI * 0.8]
        },
        BRAIN: {
            HIDDEN_NODES: 24,
            OUTPUT_NODES: 4
        },
        MUTATION: {
            RATE: 0.1, // %10 şansla mutasyon
            MAX_OFFSET: 0.5 // Maksimum eklenecek sapma
        },
        ELITE_COUNT: 5 // Bir sonraki nesle kopyalanacak şampiyon sayısı
    },

    // Trafik Ayarları
    TRAFFIC: {
        DEFAULT_COUNT: 15,
        LANE_OFFSET: 0.22 // Yol genişliğinin %22'si
    },

    // Dünya ve Harita Ayarları
    WORLD: {
        LIGHTS: {
            GREEN_DURATION: 4,
            YELLOW_DURATION: 2,
            RED_DURATION: 4
        }
    }
};
