import * as THREE from "three"
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";


async function loadModel(url) {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url)
    //gltf.animations.forEach(c => console.log(c.name, c.duration, c.tracks.map(t => t.name)));
    return gltf
}

export async function createPlayer() {
    const model = await loadModel('./walkingSword.glb');
    model.scene.scale.setScalar(5);          
    model.scene.rotation.x = Math.PI / 2;
    console.log(model.animations);      
    console.log(model.animations[0].duration)
    
    return model
}

export const position = {
    oldRow: 0,
    oldTile: 0,
    currentRow: 0,
    currentTile: 0,
    isStopped: true,
    destinationRow: 0,
    destinationTile: 0,
    stepIndex: -1, //stepCompleted increments to 0 immediately after moving
    tickStart: false,
    oldRotation: 0,
    newRotation: 0,
    delta: 0
}

export const movesQueue = []

export function queueMove(direction) {
    movesQueue.push(direction)
}
export function resetQueue() {
    movesQueue.length = 0
}

const directionLookup = {
    right:{x:1,y:0,rotation:0},
    forward:{x:0,y:1,rotation:Math.PI/2},
    left:{x:-1,y:0,rotation:Math.PI},
    backward:{x:0,y:-1,rotation:3 * Math.PI/2},
    
    forwardright:{x:1,y:1,rotation:Math.PI/4},
    forwardleft:{x:-1,y:1,rotation:3 * Math.PI/4},
    backwardleft:{x:-1,y:-1,rotation:5 * Math.PI/4},
    backwardright:{x:1,y:-1,rotation:7 * Math.PI/4}
    
}

export function setPosition(player, progress) {
    
    let startX = position.oldTile * 42
    let startY = position.oldRow * 42
    let endX = position.currentTile * 42
    let endY = position.currentRow * 42
    //console.log(position.destinationRow, position.destinationTile)
    position.isStopped = Math.hypot(player.scene.position.x - position.destinationTile, player.scene.position.y - position.destinationRow) < 2

    player.scene.position.x = THREE.MathUtils.lerp(startX, endX, progress)
    player.scene.position.y = THREE.MathUtils.lerp(startY, endY, progress)
    //player might not be centered
    player.scene.rotation.y = THREE.MathUtils.lerp(position.oldRotation, position.oldRotation + position.delta, Math.min(progress * 3,1))

    //if (Math.round(player.scene.position.x) === endX && Math.round(player.scene.position.y) === endY) {
    //if (Math.round(player.scene.position.x) === position.destinationTile && Math.round(player.scene.position.y) === position.destinationRow) return
    //position.isStopped = false

    // player.position.x = position.currentTile * 42
    // player.position.y = position.currentRow * 42
    
}

export function stepCompleted() {
    
    //console.log(movesQueue[0])
    const direction = movesQueue.shift()
    position.oldRow = position.currentRow
    position.oldTile = position.currentTile
    position.delta = 0
    position.oldRotation = position.newRotation
    if (direction) {
        //console.log("here")
	    position.tickStart = true 
        position.currentTile += directionLookup[direction].x 
        position.currentRow += directionLookup[direction].y
	    position.newRotation = directionLookup[direction].rotation
	    position.stepIndex = (position.stepIndex + 1) % 2 
        position.delta = ((position.newRotation-position.oldRotation + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI
    } 
    
}

