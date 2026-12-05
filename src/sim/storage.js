/**
 * @file storage.js
 * @description LocalStorage Kayıt/Yükleme işlemleri
 */

class StorageManager {
    static STORAGE_KEY = "brain";
    static ALL_TIME_BEST_KEY = "allTimeBestScore";
    static CAR_COUNT_KEY = "carCount";
    
    /**
     * @returns {Object|null}
     */
    static loadBestBrain() {
        if (!localStorage.getItem(this.STORAGE_KEY)) return null;
        try {
            return JSON.parse(localStorage.getItem(this.STORAGE_KEY));
        } catch (e) {
            console.error("Kayıt yüklenemedi:", e);
            return null;
        }
    }

    /**
     * @param {Object} brain 
     * @param {number} generation 
     * @param {number} score 
     */
    static saveState(brain, generation, score) {
        const data = {
            brain: brain,
            generation: generation,
            score: score,
            date: new Date().toLocaleString("tr-TR")
        };
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
        this.saveAllTimeBest(score);
    }

    static saveAllTimeBest(score) {
        const currentBest = this.getAllTimeBest();
        if (score > currentBest) {
            localStorage.setItem(this.ALL_TIME_BEST_KEY, score.toString());
        }
    }

    static getAllTimeBest() {
        return parseInt(localStorage.getItem(this.ALL_TIME_BEST_KEY)) || 0;
    }

    static clearState() {
        localStorage.removeItem(this.STORAGE_KEY);
        localStorage.removeItem(this.ALL_TIME_BEST_KEY);
        localStorage.removeItem("learningHistory");
    }

    static getCarCount() {
        return parseInt(localStorage.getItem(this.CAR_COUNT_KEY)) || 100;
    }
}
