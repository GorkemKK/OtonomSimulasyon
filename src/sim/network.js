class NeuralNetwork{
    constructor(neuronCounts){
        this.levels=[];
        for(let i=0;i<neuronCounts.length-1;i++){
            this.levels.push(new Level(
                neuronCounts[i],neuronCounts[i+1]
            ));
        }
    }

    static feedForward(givenInputs,network){
        let outputs=Level.feedForward(
            givenInputs,network.levels[0]);
        for(let i=1;i<network.levels.length;i++){
            outputs=Level.feedForward(
                outputs,network.levels[i]);
        }
        return outputs;
    }

    static mutate(network, amount = 0.1) {
        network.levels.forEach(level => {
            for(let i=0;i<level.biases.length;i++){
                if(Math.random() < amount){
                    level.biases[i] += (Math.random() * 2 - 1) * 0.5;
                    // Sınırlandırma (Clamping) -1 ile 1 arası
                    if(level.biases[i] > 1) level.biases[i] = 1;
                    if(level.biases[i] < -1) level.biases[i] = -1;
                }
            }
            for(let i=0;i<level.weights.length;i++){
                for(let j=0;j<level.weights[i].length;j++){
                    if(Math.random() < amount){
                        level.weights[i][j] += (Math.random() * 2 - 1) * 0.5;
                        if(level.weights[i][j] > 1) level.weights[i][j] = 1;
                        if(level.weights[i][j] < -1) level.weights[i][j] = -1;
                    }
                }
            }
        });
    }

    static crossover(network1, network2) {
        // Create a new network with the same structure
        const neuronCounts = [];
        for (let i = 0; i < network1.levels.length; i++) {
            neuronCounts.push(network1.levels[i].inputs.length);
        }
        neuronCounts.push(network1.levels[network1.levels.length - 1].outputs.length);
        
        const offspring = new NeuralNetwork(neuronCounts);

        offspring.levels.forEach((level, i) => {
            for(let j=0; j<level.biases.length; j++){
                level.biases[j] = Math.random() < 0.5 
                    ? network1.levels[i].biases[j] 
                    : network2.levels[i].biases[j];
            }
            for(let j=0; j<level.weights.length; j++){
                for(let k=0; k<level.weights[j].length; k++){
                    level.weights[j][k] = Math.random() < 0.5 
                        ? network1.levels[i].weights[j][k] 
                        : network2.levels[i].weights[j][k];
                }
            }
        });

        return offspring;
    }
}

class Level{
    constructor(inputCount,outputCount){
        this.inputs=new Array(inputCount);
        this.outputs=new Array(outputCount);
        this.biases=new Array(outputCount);

        this.weights=[];
        for(let i=0;i<inputCount;i++){
            this.weights[i]=new Array(outputCount);
        }

        Level.#randomize(this);
    }

    static #randomize(level){
        for(let i=0;i<level.inputs.length;i++){
            for(let j=0;j<level.outputs.length;j++){
                level.weights[i][j]=Math.random()*2-1;
            }
        }

        for(let i=0;i<level.biases.length;i++){
            level.biases[i]=Math.random()*2-1;
        }
    }

    static feedForward(givenInputs,level){
        for(let i=0;i<level.inputs.length;i++){
            level.inputs[i]=givenInputs[i];
        }

        for(let i=0;i<level.outputs.length;i++){
            let sum=0
            for(let j=0;j<level.inputs.length;j++){
                sum+=level.inputs[j]*level.weights[j][i];
            }

            if(sum>level.biases[i]){
                level.outputs[i]=1;
            }else{
                level.outputs[i]=0;
            } 
        }

        return level.outputs;
    }
}
