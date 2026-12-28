// DB Explorer product page: download order, menus, themes and theme particles.

// Put the right download first on macOS and Linux (Windows is first by default)
if (/Mac|Linux|X11/.test(navigator.userAgent) && !/Windows|Android|iPhone|iPad/.test(navigator.userAgent)) {
  document.querySelectorAll('[data-dl="other"]').forEach(function(other) {
    var win = other.parentNode.querySelector('[data-dl="windows"]');
    other.classList.add('dbx-btn-primary');
    win.classList.remove('dbx-btn-primary');
    other.parentNode.insertBefore(other, win);
  });
}

// Theme and sign-in menus
(function() {
  var buttons = Array.from(document.querySelectorAll('[data-menu]'));
  function panelOf(button) { return document.getElementById(button.getAttribute('aria-controls')); }
  function set(button, open) {
    button.setAttribute('aria-expanded', String(open));
    panelOf(button).hidden = !open;
  }
  buttons.forEach(function(button) {
    button.addEventListener('click', function() {
      var open = button.getAttribute('aria-expanded') !== 'true';
      buttons.forEach(function(b) { set(b, b === button && open); });
    });
    button.parentNode.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') { set(button, false); button.focus(); }
    });
  });
  document.addEventListener('click', function(e) {
    buttons.forEach(function(b) { if (!b.parentNode.contains(e.target)) set(b, false); });
  });
})();

// ===== Theme Particle Animations =====
(function() {
  var canvas = document.getElementById('themeCanvas');
  var ctx = canvas.getContext('2d');
  var particles = [];
  var animId = null;
  var W = 0, H = 0;

  function resize() {
    W = document.documentElement.clientWidth;
    H = window.innerHeight;
    canvas.width = W;
    canvas.height = H;
  }
  window.addEventListener('resize', function() { if (animId) resize(); });

  function Particle(type) {
    this.x = Math.random() * W;
    this.y = -20 - Math.random() * 120;
    this.type = type;
    this.alpha = 0.8 + Math.random() * 0.2;
    this.size = 10 + Math.random() * 18;
    this.vy = 1.2 + Math.random() * 2.8;
    this.vx = (Math.random() - 0.5) * 2;
    this.rot = Math.random() * 6.28;
    this.rotV = (Math.random() - 0.5) * 0.08;
    this.wobble = Math.random() * 6.28;
    this.wobbleV = 0.02 + Math.random() * 0.04;
    this.alive = true;
  }

  Particle.prototype.update = function() {
    this.y += this.vy;
    this.wobble += this.wobbleV;
    this.x += this.vx + Math.sin(this.wobble) * 0.7;
    this.rot += this.rotV;
    this.alpha -= 0.004;
    if (this.y > H + 40 || this.alpha <= 0) this.alive = false;
  };

  Particle.prototype.draw = function() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);
    ctx.globalAlpha = Math.max(0, this.alpha);

    if (this.type === 'bubble') this.drawBubble();
    else if (this.type === 'leaf') this.drawLeaf();
    else if (this.type === 'star') this.drawStar();
    else if (this.type === 'petal') this.drawPetal();
    else if (this.type === 'sparkle') this.drawSparkle();

    ctx.restore();
  };

  Particle.prototype.drawBubble = function() {
    var r = this.size * 0.65;
    // body
    var g = ctx.createRadialGradient(-r*0.3, -r*0.3, r*0.05, 0, 0, r);
    g.addColorStop(0, 'rgba(120, 210, 255, 0.5)');
    g.addColorStop(0.6, 'rgba(14, 165, 233, 0.2)');
    g.addColorStop(1, 'rgba(14, 165, 233, 0.02)');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 6.28);
    ctx.fillStyle = g;
    ctx.fill();
    // highlight
    ctx.beginPath();
    ctx.arc(-r*0.3, -r*0.3, r*0.22, 0, 6.28);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fill();
    // rim
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 6.28);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  };

  Particle.prototype.drawLeaf = function() {
    var s = this.size * 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s*0.7, -s*0.5, s*0.7, s*0.4, 0, s);
    ctx.bezierCurveTo(-s*0.7, s*0.4, -s*0.7, -s*0.5, 0, -s);
    ctx.closePath();
    var g = ctx.createLinearGradient(0, -s, 0, s);
    g.addColorStop(0, '#4ade80');
    g.addColorStop(1, '#15803d');
    ctx.fillStyle = g;
    ctx.fill();
    // vein
    ctx.beginPath();
    ctx.moveTo(0, -s*0.7);
    ctx.lineTo(0, s*0.7);
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
  };

  Particle.prototype.drawStar = function() {
    var s = this.size * 0.55;
    ctx.beginPath();
    for (var i = 0; i < 8; i++) {
      var r = i % 2 === 0 ? s : s * 0.38;
      var a = (i * Math.PI) / 4 - Math.PI / 2;
      var px = Math.cos(a) * r;
      var py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.4, '#e9d5ff');
    g.addColorStop(1, '#a855f7');
    ctx.fillStyle = g;
    ctx.fill();
    // glow
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  };

  Particle.prototype.drawPetal = function() {
    var s = this.size * 0.65;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s*0.9, -s*0.4, s*0.6, s*0.5, 0, s*0.35);
    ctx.bezierCurveTo(-s*0.6, s*0.5, -s*0.9, -s*0.4, 0, -s);
    ctx.closePath();
    var g = ctx.createLinearGradient(-s, -s, s, s);
    g.addColorStop(0, '#fecdd3');
    g.addColorStop(0.5, '#fb7185');
    g.addColorStop(1, '#e11d48');
    ctx.fillStyle = g;
    ctx.fill();
    // highlight
    ctx.beginPath();
    ctx.arc(-s*0.15, -s*0.35, s*0.18, 0, 6.28);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fill();
  };

  Particle.prototype.drawSparkle = function() {
    var s = this.size * 0.35;
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.4, 'rgba(59, 130, 246, 0.4)');
    g.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.beginPath();
    ctx.arc(0, 0, s, 0, 6.28);
    ctx.fillStyle = g;
    ctx.fill();
  };

  function spawnParticles(type, count) {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
    resize(); // ensure canvas matches viewport
    particles = [];

    var spawned = 0;
    var timer = setInterval(function() {
      var batch = Math.min(5, count - spawned);
      for (var i = 0; i < batch; i++) {
        particles.push(new Particle(type));
      }
      spawned += batch;
      if (spawned >= count) clearInterval(timer);
    }, 50);

    function loop() {
      ctx.clearRect(0, 0, W, H);
      var alive = [];
      for (var i = 0; i < particles.length; i++) {
        particles[i].update();
        if (particles[i].alive) {
          particles[i].draw();
          alive.push(particles[i]);
        }
      }
      particles = alive;
      if (particles.length > 0 || spawned < count) {
        animId = requestAnimationFrame(loop);
      } else {
        ctx.clearRect(0, 0, W, H);
        animId = null;
      }
    }
    animId = requestAnimationFrame(loop);
  }

  var themeAnimations = {
    ocean:    { type: 'bubble',  count: 45 },
    forest:   { type: 'leaf',    count: 40 },
    sunset:   { type: 'star',    count: 50 },
    rose:     { type: 'petal',   count: 45 },
    midnight: { type: 'sparkle', count: 40 },
    light:    { type: 'sparkle', count: 35 }
  };

  // Expose for theme switcher
  window.triggerThemeAnimation = function(theme) {
    var anim = themeAnimations[theme];
    if (anim && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) spawnParticles(anim.type, anim.count);
  };
})();

// Theme switcher. The saved theme is applied in the page head.
(function() {
  var options = document.querySelectorAll('.theme-option');
  function mark(theme) {
    options.forEach(function(o) { o.setAttribute('aria-pressed', String(o.dataset.theme === theme)); });
  }
  mark(document.documentElement.dataset.theme || 'midnight');
  options.forEach(function(option) {
    option.addEventListener('click', function() {
      var theme = option.dataset.theme;
      document.documentElement.dataset.theme = theme;
      try { localStorage.setItem('db-explorer-theme', theme); } catch (e) { /* storage blocked: theme lasts for this visit */ }
      mark(theme);
      window.triggerThemeAnimation(theme);
    });
  });
})();

// Demo video: load the YouTube player only when someone presses play
document.querySelectorAll('[data-video]').forEach(function(link) {
  link.addEventListener('click', function(e) {
    e.preventDefault();
    var player = document.createElement('iframe');
    player.src = 'https://www.youtube.com/embed/' + link.dataset.video + '?autoplay=1';
    player.title = 'DB Explorer Demo';
    player.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    player.allowFullscreen = true;
    link.replaceWith(player);
    player.focus();
  });
});
