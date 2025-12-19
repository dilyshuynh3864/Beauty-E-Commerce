/**
 * Hero Animation JavaScript
 * Beauté d'Amies - Homepage Hero Animation
 * 
 * Handles the click-triggered fullscreen animation overlay
 * for the homepage hero section.
 */

document.addEventListener('DOMContentLoaded', function() {
  const heroSection = document.getElementById('hero-section');
  const heroAnimation = document.getElementById('hero-animation');
  
  if (!heroSection || !heroAnimation) {
    console.warn('Hero animation elements not found');
    return;
  }

  /**
   * Show the fullscreen animation overlay
   */
  function showAnimation() {
    heroAnimation.classList.add('active');
    document.body.style.overflow = 'hidden'; // Prevent scrolling
  }

  /**
   * Hide the fullscreen animation overlay with fade effect
   */
  function hideAnimation() {
    heroAnimation.classList.add('fade-out');
    
    setTimeout(function() {
      heroAnimation.classList.remove('active', 'fade-out');
      document.body.style.overflow = ''; // Re-enable scrolling
    }, 500);
  }

  // Show animation when hero section is clicked
  heroSection.addEventListener('click', function(e) {
    // Prevent triggering if clicking on a link inside hero
    if (e.target.tagName === 'A') return;
    showAnimation();
  });
  
  // Close animation when clicking anywhere on the overlay
  heroAnimation.addEventListener('click', function() {
    hideAnimation();
  });
  
  // Close with Escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && heroAnimation.classList.contains('active')) {
      hideAnimation();
    }
  });

  // Optional: Auto-close after animation completes (uncomment if desired)
  // setTimeout(function() {
  //   if (heroAnimation.classList.contains('active')) {
  //     hideAnimation();
  //   }
  // }, 6000);
});
