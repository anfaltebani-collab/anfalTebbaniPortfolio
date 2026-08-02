// main.js - updated: supports a 'Room' model with clickable door animation

// Initialize AOS (Animate On Scroll)
AOS.init();


// Initialize everything when the page loads
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initialisation des modèles 3D...');
    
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
