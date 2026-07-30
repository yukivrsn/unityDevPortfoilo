/* ==========================================================================
   RETRO ARCADE MINI-GAME ENGINE (SPACE DEFENDER 3D/2D)
   ========================================================================== */

import { soundFx } from './sound.js';

export class ArcadeGameEngine {
  constructor(canvasId, scoreElId, healthElId, gameOverElId, finalScoreElId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.scoreEl = document.getElementById(scoreElId);
    this.healthEl = document.getElementById(healthElId);
    this.gameOverEl = document.getElementById(gameOverElId);
    this.finalScoreEl = document.getElementById(finalScoreElId);

    this.isRunning = false;
    this.score = 0;
    this.health = 100;

    this.player = {
      x: 0,
      y: 0,
      width: 40,
      height: 30,
      speed: 7
    };

    this.bullets = [];
    this.asteroids = [];
    this.stars = [];
    this.keys = {};

    this.boundLoop = this.loop.bind(this);
    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);

    this.initStars();
  }

  initStars() {
    this.stars = [];
    for (let i = 0; i < 60; i++) {
      this.stars.push({
        x: Math.random() * 800,
        y: Math.random() * 600,
        size: Math.random() * 2 + 1,
        speed: Math.random() * 3 + 1
      });
    }
  }

  start() {
    if (!this.canvas || !this.ctx) return;

    // Set canvas dimensions
    this.canvas.width = this.canvas.clientWidth || 680;
    this.canvas.height = this.canvas.clientHeight || 450;

    this.player.x = this.canvas.width / 2 - 20;
    this.player.y = this.canvas.height - 60;

    this.score = 0;
    this.health = 100;
    this.bullets = [];
    this.asteroids = [];
    this.isRunning = true;

    if (this.scoreEl) this.scoreEl.textContent = '00000';
    if (this.healthEl) this.healthEl.textContent = '100%';
    if (this.gameOverEl) this.gameOverEl.classList.add('hidden');

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);

    soundFx.playCoinIn();
    requestAnimationFrame(this.boundLoop);
  }

  stop() {
    this.isRunning = false;
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
  }

  handleKeyDown(e) {
    this.keys[e.code] = true;
    if (e.code === 'Space' && this.isRunning) {
      e.preventDefault();
      this.fireBullet();
    }
  }

  handleKeyUp(e) {
    this.keys[e.code] = false;
  }

  fireBullet() {
    this.bullets.push({
      x: this.player.x + this.player.width / 2 - 3,
      y: this.player.y,
      width: 6,
      height: 14,
      speed: 10
    });
    soundFx.playLaser();
  }

  spawnAsteroid() {
    if (Math.random() < 0.04) {
      const size = Math.random() * 24 + 20;
      this.asteroids.push({
        x: Math.random() * (this.canvas.width - size),
        y: -size,
        size: size,
        speed: Math.random() * 2 + 2,
        color: Math.random() > 0.5 ? '#ff007f' : '#00f0ff'
      });
    }
  }

  update() {
    // Player controls
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) {
      this.player.x = Math.max(10, this.player.x - this.player.speed);
    }
    if (this.keys['KeyD'] || this.keys['ArrowRight']) {
      this.player.x = Math.min(this.canvas.width - this.player.width - 10, this.player.x + this.player.speed);
    }

    // Stars background
    this.stars.forEach(star => {
      star.y += star.speed;
      if (star.y > this.canvas.height) {
        star.y = 0;
        star.x = Math.random() * this.canvas.width;
      }
    });

    // Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.y -= b.speed;
      if (b.y < -20) {
        this.bullets.splice(i, 1);
      }
    }

    // Asteroids
    this.spawnAsteroid();
    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const ast = this.asteroids[i];
      ast.y += ast.speed;

      // Check collision with player
      if (
        ast.x < this.player.x + this.player.width &&
        ast.x + ast.size > this.player.x &&
        ast.y < this.player.y + this.player.height &&
        ast.y + ast.size > this.player.y
      ) {
        this.health -= 20;
        this.asteroids.splice(i, 1);
        if (this.healthEl) this.healthEl.textContent = `${Math.max(0, this.health)}%`;

        if (this.health <= 0) {
          this.gameOver();
          return;
        }
        continue;
      }

      // Check collision with bullets
      for (let j = this.bullets.length - 1; j >= 0; j--) {
        const b = this.bullets[j];
        if (
          b.x < ast.x + ast.size &&
          b.x + b.width > ast.x &&
          b.y < ast.y + ast.size &&
          b.y + b.height > ast.y
        ) {
          this.score += 150;
          if (this.scoreEl) this.scoreEl.textContent = String(this.score).padStart(5, '0');
          this.asteroids.splice(i, 1);
          this.bullets.splice(j, 1);
          break;
        }
      }

      // Out of bounds
      if (ast.y > this.canvas.height + 30) {
        this.asteroids.splice(i, 1);
      }
    }
  }

  draw() {
    this.ctx.fillStyle = '#05070c';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Render stars
    this.ctx.fillStyle = '#ffffff';
    this.stars.forEach(s => {
      this.ctx.fillRect(s.x, s.y, s.size, s.size);
    });

    // Render player (Cyber Fighter)
    this.ctx.fillStyle = '#00f0ff';
    this.ctx.beginPath();
    this.ctx.moveTo(this.player.x + this.player.width / 2, this.player.y);
    this.ctx.lineTo(this.player.x + this.player.width, this.player.y + this.player.height);
    this.ctx.lineTo(this.player.x, this.player.y + this.player.height);
    this.ctx.closePath();
    this.ctx.fill();

    // Player thruster glow
    this.ctx.fillStyle = '#ff007f';
    this.ctx.fillRect(this.player.x + 14, this.player.y + this.player.height, 12, 8 + Math.random() * 6);

    // Render bullets
    this.ctx.fillStyle = '#00ff66';
    this.ctx.shadowBlur = 8;
    this.ctx.shadowColor = '#00ff66';
    this.bullets.forEach(b => {
      this.ctx.fillRect(b.x, b.y, b.width, b.height);
    });
    this.ctx.shadowBlur = 0;

    // Render asteroids
    this.asteroids.forEach(ast => {
      this.ctx.fillStyle = ast.color;
      this.ctx.shadowBlur = 10;
      this.ctx.shadowColor = ast.color;
      this.ctx.beginPath();
      this.ctx.arc(ast.x + ast.size / 2, ast.y + ast.size / 2, ast.size / 2, 0, Math.PI * 2);
      this.ctx.fill();
    });
    this.ctx.shadowBlur = 0;
  }

  loop() {
    if (!this.isRunning) return;
    this.update();
    this.draw();
    requestAnimationFrame(this.boundLoop);
  }

  gameOver() {
    this.isRunning = false;
    if (this.finalScoreEl) this.finalScoreEl.textContent = this.score;
    if (this.gameOverEl) this.gameOverEl.classList.remove('hidden');
  }
}
