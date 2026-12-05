import * as THREE from "three"
import { createControls } from "./components/OrbitControls";
import { createCamera } from "./components/Camera.js";
import { createPlayer, position, movesQueue, resetQueue, setPosition, stepCompleted } from "./components/Player.js"
import { initializeMap, map } from "./components/Map.js";
import { createRenderer } from "./components/Renderer.js"
import { createScene } from "./components/Scene.js";
import "./style.css"

import { EffectComposer } from "three/examples/jsm/Addons.js"
import { RenderPass } from "three/examples/jsm/Addons.js"
import { OutlinePass } from "three/examples/jsm/Addons.js"

import { createGUI } from "./components/gui.js";
import { buildQueue } from "./animatePlayer.js";
import { resetRendererAndSceneState } from "three/src/renderers/common/RendererUtils.js";

const camera = createCamera()
const player = await createPlayer()

initializeMap()
const scene = createScene( camera, player.scene, map)
const renderer = createRenderer()
const controller = createControls( camera, renderer)
console.log(scene.children[3])

controller.mouseButtons = {
    MIDDLE: THREE.MOUSE.ROTATE
}

let selectedObjects = [];
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const clock = new THREE.Clock();

/**
 * Init Postprocessing
 */


const effectComposer = new EffectComposer(renderer)
effectComposer.setSize(window.innerWidth, window.innerHeight)

const renderPass = new RenderPass( scene, camera );
effectComposer.addPass( renderPass );

const outlinePass = new OutlinePass( new THREE.Vector2( window.innerWidth, window.innerHeight ), scene, camera );
effectComposer.addPass( outlinePass );


window.addEventListener('resize', () => {
  effectComposer.setSize(window.innerWidth, window.innerHeight);
  outlinePass.setSize(window.innerWidth, window.innerHeight);
});

renderer.domElement.addEventListener( 'pointermove', onPointerMove );

function onPointerMove( event ) {
    if ( event.isPrimary === false ) return;
    mouse.x = ( event.clientX / window.innerWidth ) * 2 - 1;
    mouse.y = - ( event.clientY / window.innerHeight ) * 2 + 1;
    checkIntersection();
}

function addSelectedObject( object ) {
    selectedObjects = [];
    selectedObjects.push( object );
}

function checkIntersection() {
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObject(scene, true);

    //player object cant be selected
    const hit = intersects.find((i) => {
        let obj = i.object;
        while (obj) {
            if (obj === player.scene) return false;
            obj = obj.parent;
        }
        return true;
    });

    if (hit) {
        addSelectedObject(hit.object);
        outlinePass.selectedObjects = selectedObjects;
    } else {
        outlinePass.selectedObjects = [];
    }
}

const moveClock = new THREE.Clock(false)

const worldPos = new THREE.Vector3();
const worldQuat = new THREE.Quaternion();
const worldScale = new THREE.Vector3();

const oldPos = new THREE.Vector3()

window.addEventListener( 'click', () => {
    //currentpos

    oldPos.x = position.currentTile * 42
    oldPos.y = position.currentRow * 42
    oldPos.z = 1.5
    //worldpos
    
    selectedObjects[0].updateMatrixWorld(true);
    selectedObjects[0].matrixWorld.decompose(worldPos, worldQuat, worldScale);
    //console.log(worldPos, oldPos)
    //camera.position.x = 100
    controller.update()
    //console.log(position)
    //console.log(movesQueue)
    position.destinationRow = worldPos.y
    position.destinationTile = worldPos.x
    if (movesQueue.length > 0) {
        resetQueue()
    }
    let xDifference = (worldPos.x - oldPos.x)/42 
    let yDifference = (worldPos.y - oldPos.y)/42
    buildQueue(xDifference, yDifference)
    //console.log(movesQueue)
    
    
}) 


createGUI(outlinePass)
moveClock.start()

let tickCount = 0
const TICK_INTERVAL = 0.6;
let lastTickTime = 0;
let delta = 0

let mixer = new THREE.AnimationMixer(player.scene);

function Walking(progress) {
    //console.log("Walk")
    player.animations.forEach((clip) => {
        const action = mixer.clipAction(clip);
        action.play();
        action.paused = true; // we drive time manually
        const fraction = (position.stepIndex + progress) / 2;
        //console.log(position.stepIndex, progress, Math.hypot(player.scene.position.x - position.destinationTile, player.scene.position.y - position.destinationRow))
	//console.log(position.stepIndex, progress, fraction) 
        action.time = fraction * clip.duration;
    });
    mixer.update(0); // apply pose without advancing time
}

function StopWalking() {
    //console.log("Stop")
    position.tickStart = false
    position.stepIndex = -1
    player.animations.forEach((clip) => {
        const action = mixer.clipAction(clip);
        action.reset();        // Resets time to 0 and unpauses
        action.paused = true;  // Immediately pauses on frame 0
    });
    
    mixer.update(0);           // Forces the 3D model to visually snap to frame 0
}


const tick = () => {
    console.log(player.scene.rotation.y)
    const elapsed = moveClock.getElapsedTime();
    const progress = Math.min((elapsed - lastTickTime) / TICK_INTERVAL, 1);
    delta = moveClock.getDelta();
    //console.log(position.isStopped) 
    if (!position.isStopped && position.tickStart) Walking(progress)
    if (position.isStopped) StopWalking()
    

    camera.position.x = player.scene.position.x + 300
    camera.position.y = player.scene.position.y - 300
    controller.target = player.scene.position
    controller.update()
   
    setPosition(player, progress);

     
    while (elapsed - lastTickTime >= TICK_INTERVAL) {
        stepCompleted();
        lastTickTime += TICK_INTERVAL;
        tickCount++;
    }
    
    effectComposer.render();
    requestAnimationFrame(tick);
};

requestAnimationFrame(tick);
