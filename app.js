// --- 1. SETTINGS & VARIABLES ---
let scene, camera, renderer, particles, targetPositions;
const particleCount = 4000; // Increased for better detail
const videoElement = document.getElementsByClassName('input_video')[0];
const canvas = document.getElementById('three-canvas');

// --- 2. INITIALIZE THREE.JS ---
function initThree() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.z = 18;

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    targetPositions = new Float32Array(particleCount * 3);

    // Initial random spread
    for (let i = 0; i < particleCount * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 40;
        targetPositions[i] = positions[i];
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    // Glowing Purple Material
    const material = new THREE.PointsMaterial({ 
        color: 0xbc13fe, 
        size: 0.07, 
        transparent: true, 
        blending: THREE.AdditiveBlending,
        depthWrite: false 
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);
}

// --- 3. SHAPE MATHEMATICS ---
function createHeart() {
    for (let i = 0; i < particleCount; i++) {
        const t = (i / particleCount) * Math.PI * 2;
        targetPositions[i * 3] = 16 * Math.pow(Math.sin(t), 3) * 0.5;
        targetPositions[i * 3 + 1] = (13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t)) * 0.5;
        targetPositions[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }
}

function createFlower() {
    for (let i = 0; i < particleCount; i++) {
        const t = (i / particleCount) * Math.PI * 2;
        const r = 9 * Math.cos(5 * t); 
        targetPositions[i * 3] = r * Math.cos(t);
        targetPositions[i * 3 + 1] = r * Math.sin(t);
        targetPositions[i * 3 + 2] = (Math.random() - 0.5) * 2;
    }
}

function createSaturn() {
    for (let i = 0; i < particleCount; i++) {
        if (i < particleCount * 0.6) { // Planet Body
            const phi = Math.acos(-1 + (2 * i) / (particleCount * 0.6));
            const theta = Math.sqrt(particleCount * 0.6 * Math.PI) * phi;
            targetPositions[i * 3] = Math.cos(theta) * Math.sin(phi) * 5;
            targetPositions[i * 3 + 1] = Math.sin(theta) * Math.sin(phi) * 5;
            targetPositions[i * 3 + 2] = Math.cos(phi) * 5;
        } else { // The Rings
            const angle = Math.random() * Math.PI * 2;
            const r = 7 + Math.random() * 3;
            targetPositions[i * 3] = Math.cos(angle) * r;
            targetPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.5;
            targetPositions[i * 3 + 2] = Math.sin(angle) * r;
        }
    }
}

function resetParticles() {
    for (let i = 0; i < particleCount * 3; i++) {
        targetPositions[i] = (Math.random() - 0.5) * 35;
    }
}

// --- 4. HAND TRACKING (MediaPipe) ---
const hands = new Hands({locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`});
hands.setOptions({ maxNumHands: 1, modelComplexity: 1, minDetectionConfidence: 0.6 });

hands.onResults((results) => {
    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        const hand = results.multiHandLandmarks[0];
        
        // Check if fingers are up
        const isUp = (id) => hand[id].y < hand[id - 2].y;
        const indexUp = isUp(8), middleUp = isUp(12), ringUp = isUp(16), pinkyUp = isUp(20);
        const pinchDist = Math.hypot(hand[8].x - hand[4].x, hand[8].y - hand[4].y);

        if (pinchDist < 0.05) {
            createHeart();
            document.getElementById('gesture-name').innerText = "Purple Heart";
        } else if (indexUp && middleUp && !ringUp) {
            createFlower();
            document.getElementById('gesture-name').innerText = "Neon Flower";
        } else if (indexUp && middleUp && ringUp && pinkyUp) {
            createSaturn();
            document.getElementById('gesture-name').innerText = "Saturn Rings";
        } else if (!indexUp && !middleUp && !ringUp) {
            resetParticles();
            document.getElementById('gesture-name').innerText = "Floating Mist";
        }
        
        // Particles lean toward hand
        particles.position.x += ( (hand[8].x - 0.5) * -15 - particles.position.x) * 0.1;
        particles.position.y += ( (hand[8].y - 0.5) * -15 - particles.position.y) * 0.1;
    }
});

// --- 5. ANIMATION LOOP ---
function animate() {
    requestAnimationFrame(animate);
    const positions = particles.geometry.attributes.position.array;
    const time = Date.now() * 0.001;

    for (let i = 0; i < particleCount * 3; i++) {
        // Smooth transition to target shape
        positions[i] += (targetPositions[i] - positions[i]) * 0.08;
        // The swimming/vibrating motion
        positions[i] += Math.sin(time + i) * 0.007; 
    }

    particles.geometry.attributes.position.needsUpdate = true;
    particles.rotation.y += 0.002; 
    renderer.render(scene, camera);
}

// --- 6. DRAG & RESIZE FACE CAM ---
const container = document.getElementById("video-container");
const header = document.getElementById("video-header");
const resizer = document.getElementById("resizer");

let isDragging = false;
header.onmousedown = (e) => {
    isDragging = true;
    let offsetX = e.clientX - container.offsetLeft;
    let offsetY = e.clientY - container.offsetTop;
    document.onmousemove = (ev) => {
        if (!isDragging) return;
        container.style.left = (ev.clientX - offsetX) + "px";
        container.style.top = (ev.clientY - offsetY) + "px";
        container.style.right = "auto";
    };
};

resizer.onmousedown = (e) => {
    e.preventDefault();
    document.onmousemove = (ev) => {
        const newWidth = ev.clientX - container.offsetLeft;
        if (newWidth > 150) container.style.width = newWidth + "px";
    };
};

document.onmouseup = () => {
    isDragging = false;
    document.onmousemove = null;
};

// --- 7. START SYSTEM ---
const cameraPipe = new Camera(videoElement, {
    onFrame: async () => { await hands.send({image: videoElement}); },
    width: 640, height: 480
});

initThree();
cameraPipe.start();
animate();

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});