const CONFIG = {
    CAR: {
        WIDTH: 30,
        HEIGHT: 50,
        MAX_SPEED: 3,
        FRICTION: 0.05,
        ACCELERATION: 0.2
    },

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
            RATE: 0.1,
            MAX_OFFSET: 0.5
        },
        ELITE_COUNT: 5
    },

    TRAFFIC: {
        DEFAULT_COUNT: 15,
        LANE_OFFSET: 0.22
    },

    WORLD: {
        LIGHTS: {
            GREEN_DURATION: 4,
            YELLOW_DURATION: 2,
            RED_DURATION: 4
        }
    }
};
