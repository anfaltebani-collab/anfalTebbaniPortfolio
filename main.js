// main.js - updated: supports a 'Room' model with clickable door animation

// Initialize AOS (Animate On Scroll)
AOS.init();

// 3D Model Implementation - Multi models with Swiper
let scenes = [];
let cameras = [];
let renderers = [];
let controls = [];
let models = [];
let currentModelIndex = 0;
let isRotating = true;
let swiper = null;

// Per-index door state storage
let doorStates = []; // each entry: { doorObj, initialRotY, targetRotY, animSpeed, isAnimating }

// Configuration des modèles
const modelConfigs = [
    {
        id: 'model-1',
        path: 'models/TP1.glb',
        canvasId: 'tpsCanvas1',
        loadingTextId: 'loadingText1',
        name: 'Table01'
    },
    {
        id: 'model-3',
        path: 'models/TP02.glb',
        canvasId: 'tpsCanvas3',
        loadingTextId: 'loadingText3',
        name: 'Table02'
    },
    {
        id: 'model-3',
        path: 'models/product.glb',
        canvasId: 'tpsCanvas3',
        loadingTextId: 'loadingText3',
        name: 'Scene Product'
    },
    
];

// Initialize everything when the page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initialisation des modèles 3D...');
    
    // Initialize arrays
    modelConfigs.forEach((config, i) => {
        scenes[i] = null;
        cameras[i] = null;
        renderers[i] = null;
        controls[i] = null;
        models[i] = null;
        doorStates[i] = null;
    });

    // Initialize all models
    modelConfigs.forEach((config, index) => {
        initModel(index, config);
    });
    
    // Initialize Swiper after models are set up
    initSwiper();
    
    // Create Blender-like controls panel
    createBlenderControls();
    
    // Handle window resize
    window.addEventListener('resize', onWindowResize);
    
    // Start animation loop
    animate();
});

// Swiper initialization
function initSwiper() {
    console.log('🔄 Initialisation du Swiper...');
    
    swiper = new Swiper('.swiper-3d', {
        slidesPerView: 1,
        spaceBetween: 30,
        loop: true,
        centeredSlides: true,
        effect: 'slide',
        speed: 600,
        navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev',
        },
        pagination: {
            el: '.swiper-pagination',
            clickable: true,
            renderBullet: function (index, className) {
                const modelName = modelConfigs[index]?.name || `Model ${index + 1}`;
                return `<span class="${className}" title="${modelName}"></span>`;
            },
        },
        on: {
            slideChange: function () {
                currentModelIndex = this.realIndex;
                updateModelInfo();
                console.log(`🔄 Swiper changed to: ${modelConfigs[currentModelIndex]?.name}`);
            },
            init: function () {
                console.log('✅ Swiper initialisé');
                updateModelInfo();
            }
        }
    });
}

// Initialize an individual model canvas/scene
function initModel(index, config) {
    const canvas = document.getElementById(config.canvasId);
    const loadingText = document.getElementById(config.loadingTextId);
    
    if (!canvas) {
        console.warn(`Canvas not found: ${config.canvasId} (index ${index})`);
        return;
    }
    
    console.log(`🎮 Initialisation du modèle ${index + 1}: ${config.name}`);
    
    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000); // dark background to blend with page
    scenes[index] = scene;
    
    // Camera
    const camera = new THREE.PerspectiveCamera(50, canvas.clientWidth / canvas.clientHeight, 0.1, 2000);
    camera.position.set(0, 1.2, 3);
    cameras[index] = camera;
    
    // Renderer
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderers[index] = renderer;
    
    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const dir1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dir1.position.set(5, 10, 5);
    dir1.castShadow = true;
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0xffffff, 0.3);
    dir2.position.set(-5, 5, -5);
    scene.add(dir2);
    
    // Orbit controls
    const control = new THREE.OrbitControls(camera, renderer.domElement);
    control.enableDamping = true;
    control.dampingFactor = 0.05;
    control.screenSpacePanning = true;
    control.minDistance = 0.6;
    control.maxDistance = 10;
    control.maxPolarAngle = Math.PI;
    controls[index] = control;
    
    // Raycaster for interaction (per-canvas)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    // Load the model
    loadModel(index, config.path, loadingText, () => {
        // After model loaded, bind pointer events for this canvas (for clicking the door)
        renderer.domElement.style.cursor = 'grab';
        renderer.domElement.addEventListener('pointerdown', onPointerDown);
        function onPointerDown(event) {
            if (!models[index]) return;
            // Normalize pointer relative to canvas
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            raycaster.setFromCamera(pointer, cameras[index]);
            // If door exists, test it first; otherwise test whole model
            const doorState = doorStates[index];
            if (doorState && doorState.doorObj) {
                const intersects = raycaster.intersectObject(doorState.doorObj, true);
                if (intersects.length > 0) {
                    // toggle door target
                    doorState.isOpen = !doorState.isOpen;
                    doorState.targetRotY = doorState.isOpen ? doorState.initialRotY + Math.PI * 0.5 : doorState.initialRotY;
                    doorState.isAnimating = true;
                    return;
                }
            }
            // fallback: see if any mesh of model was clicked
            const intersectsAll = raycaster.intersectObject(models[index], true);
            if (intersectsAll.length > 0) {
                const hit = intersectsAll[0].object;
                console.log('Clicked object:', hit.name || hit.id);
            }
        }
    });
}

// Load glTF model and handle setup
function loadModel(index, modelPath, loadingText, onLoadedCallback) {
    console.log(`📦 Loading model [${index}] : ${modelPath}`);
    if (loadingText) loadingText.style.display = 'block';

    const loader = new THREE.GLTFLoader();
    const dracoLoader = new THREE.DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
    loader.setDRACOLoader(dracoLoader);

    loader.load(
        modelPath,
        (gltf) => {
            console.log(`✅ Model ${index} loaded: `, modelPath);
            const model = gltf.scene;
            models[index] = model;
            scenes[index].add(model);

            // Centering + scale to fit the canvas
            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const center = box.getCenter(new THREE.Vector3());
            // move model so center is at origin
            model.position.x += (model.position.x - center.x);
            model.position.y += (model.position.y - center.y);
            model.position.z += (model.position.z - center.z);

            // Scale down/up uniformly to fit
            const maxDim = Math.max(size.x, size.y, size.z);
            if (maxDim > 0) {
                const scale = 2.0 / maxDim; // adjust 2.0 as base size
                model.scale.multiplyScalar(scale);
            }

            // Try to find a Door object inside model
            let doorObj = model.getObjectByName('Door') || model.getObjectByName('door') || null;
            if (doorObj) {
                console.log(`🚪 Door object found in model ${index}:`, doorObj.name);
                // store door state for animation & clicks
                const initialY = doorObj.rotation.y;
                doorStates[index] = {
                    doorObj: doorObj,
                    initialRotY: initialY,
                    targetRotY: initialY,
                    animSpeed: 0.12,   // animation lerp speed
                    isAnimating: false,
                    isOpen: false
                };
            } else {
                doorStates[index] = null;
                // not fatal — maybe model has no door
            }

            // Hide loading text
            if (loadingText) loadingText.style.display = 'none';

            if (typeof onLoadedCallback === 'function') onLoadedCallback();
        },
        (progress) => {
            if (loadingText && progress.total) {
                const percent = (progress.loaded / progress.total * 100).toFixed(0);
                loadingText.textContent = `Chargement... ${percent}%`;
            }
        },
        (err) => {
            console.error(`❌ Error loading model ${index}:`, err);
            if (loadingText) {
                loadingText.textContent = 'Erreur de chargement';
                loadingText.style.color = '#ff6b6b';
            }
            // fallback cube so canvas is not empty
            createFallbackModel(index);
        }
    );
}

function createFallbackModel(index) {
    const geo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
    const mat = new THREE.MeshStandardMaterial({ color: 0x4acfee, metalness: 0.2, roughness: 0.4 });
    const box = new THREE.Mesh(geo, mat);
    scenes[index].add(box);
    models[index] = box;
}

// small control panel
function createBlenderControls() {
    const controlPanel = document.createElement('div');
    controlPanel.className = 'model-controls';
    controlPanel.style.cssText = 'position:relative; margin-top:12px; text-align:center;';
    controlPanel.innerHTML = `
        <p style="margin:6px 0;">Rotation: <span id="rotationStatus">Activée</span></p>
        <p style="margin:0 0 6px 0;">Use mouse to rotate, zoom and pan</p>
    `;
    const tpsSection = document.getElementById('tps-project');
    if (tpsSection) tpsSection.appendChild(controlPanel);

    const rotationStatus = document.getElementById('rotationStatus');
    controlPanel.addEventListener('click', function() {
        isRotating = !isRotating;
        rotationStatus.textContent = isRotating ? 'Activée' : 'Désactivée';
        rotationStatus.style.color = isRotating ? '#4acfee' : '#ff6b6b';
    });
}

function updateModelInfo() {
    const info = document.querySelector('.tps-info h3');
    if (info && modelConfigs[currentModelIndex]) {
        info.textContent = `${modelConfigs[currentModelIndex].name} - 3D Model`;
    }
}

// Window resize
function onWindowResize() {
    modelConfigs.forEach((config, index) => {
        const canvas = document.getElementById(config.canvasId);
        if (canvas && cameras[index] && renderers[index]) {
            cameras[index].aspect = canvas.clientWidth / canvas.clientHeight;
            cameras[index].updateProjectionMatrix();
            renderers[index].setSize(canvas.clientWidth, canvas.clientHeight);
        }
    });
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);

    modelConfigs.forEach((config, index) => {
        if (!scenes[index] || !cameras[index] || !renderers[index] || !controls[index]) return;

        // Auto rotate model if enabled
        if (isRotating && models[index]) {
            models[index].rotation.y += 0.0025; // slight slow auto-rotation
        }

        // Door animation LERP if present
        const ds = doorStates[index];
        if (ds && ds.doorObj && ds.isAnimating) {
            // lerp toward target
            const current = ds.doorObj.rotation.y;
            const target = ds.targetRotY;
            const diff = target - current;
            // basic easing
            const step = diff * ds.animSpeed;
            ds.doorObj.rotation.y += step;
            // stop when close
            if (Math.abs(diff) < 0.002) {
                ds.doorObj.rotation.y = target;
                ds.isAnimating = false;
            }
        }

        // update controls & render
        controls[index].update();
        renderers[index].render(scenes[index], cameras[index]);
    });
}

// Contact form handler (keeps your original)
document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            alert('Thank you for your message! I will get back to you soon.');
            contactForm.reset();
        });
    }
});

// Video play functionality (keeps your original)
document.addEventListener('DOMContentLoaded', function() {
  const video = document.getElementById('tpsVideo');
  const playBtn = document.querySelector('.play-btn');
  const videoWrapper = document.getElementById('videoWrapper');

  if (playBtn && video) {
    playBtn.addEventListener('click', function() {
      video.play();
      videoWrapper.classList.add('video-playing');
    });
    video.addEventListener('click', function() {
      if (video.paused) { video.play(); videoWrapper.classList.add('video-playing'); }
      else { video.pause(); videoWrapper.classList.remove('video-playing'); }
    });
    video.addEventListener('ended', function() { videoWrapper.classList.remove('video-playing'); });
    video.addEventListener('play', function() { setTimeout(()=>{ video.controls = true; }, 1000); });
  }
});
