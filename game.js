class GeometryDash {
    constructor() {
        console.log('🎮 GeometryDash constructor called');

        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.highScoreElement = document.getElementById('highScore');
        window.game = this;

        if (!this.canvas) {
            console.error('❌ Canvas not found!');
            return;
        }

        this.setupCanvas();
        this.initGame();

        this.highScore = localStorage.getItem('geometryDashHighScore') || 0;
        if (this.highScoreElement) {
            this.highScoreElement.textContent = `🏆 Рекорд: ${this.highScore}`;
        }

        setTimeout(() => {
            this.setupEventListeners();
            this.isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
        }, 100);

        console.log('✅ Game initialized');
    }

    jump() {
        console.log('🎮 JUMP METHOD CALLED, gameState:', this.gameState);

        if (this.gameState !== 'playing') {
            console.log('⚠️ Cannot jump: game not playing');
            return;
        }

        if (!this.player.isJumping) {
            console.log('✅ Player jumps!');
            this.player.velocityY = this.jumpForce;
            this.player.isJumping = true;
            this.player.rotation = -25;
            this.player.scale = 0.8;

            this.createParticleEffect(this.player.x + this.player.width / 2, this.player.y + this.player.height, 8, '#FFFFFF');
            this.playSound('jump');

            setTimeout(() => {
                this.player.scale = 1;
            }, 100);
        } else {
            console.log('⚠️ Player already jumping');
        }
    }

    setupCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;

        window.addEventListener('resize', () => {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
            this.ground.y = this.canvas.height - 120;
        });
    }

    initGame() {
        this.gameState = 'menu';
        this.score = 0;
        this.gameSpeed = 8;
        this.gravity = 0.9;
        this.jumpForce = -18;
        this.combo = 0;
        this.multiplier = 1;
        this.screenShake = 0;

        this.player = {
            x: 100,
            y: this.canvas.height - 180,
            width: 45,
            height: 45,
            velocityY: 0,
            isJumping: false,
            rotation: 0,
            scale: 1,
            color: '#FF6B6B',
            trail: []
        };

        this.obstacles = [];
        this.obstacleTimer = 0;
        this.obstacleInterval = 70;
        this.particles = [];
        this.effects = [];
        this.collectibles = [];

        this.ground = {
            y: this.canvas.height - 120,
            height: 120
        };

        this.colorThemes = [
            { primary: '#FF6B6B', secondary: '#4ECDC4', bg: '#64B5F6' },
            { primary: '#FF9E6B', secondary: '#6BFFD3', bg: '#a18cd1' },
            { primary: '#6B83FF', secondary: '#FF6BE8', bg: '#fbc2eb' }
        ];
        this.currentTheme = 0;
    }

    setupEventListeners() {
        console.log('🔧 Setting up event listeners...');

        const startBtn = document.getElementById('startBtn');
        if (startBtn) {
            startBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.startGame();
            });
            startBtn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.startGame();
            }, { passive: false });
        }

        const restartBtn = document.getElementById('restartBtn');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => this.restartGame());
        }

        const shareBtn = document.getElementById('shareBtn');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => this.shareScore());
        }

        this.setupCanvasControls();

        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.key === ' ' || e.code === 'ArrowUp') {
                e.preventDefault();
                this.jump();
            }
        });

        if (window.Telegram && Telegram.WebApp) {
            Telegram.WebApp.ready();
            Telegram.WebApp.expand();
        }

        console.log('✅ All event listeners setup complete');
    }

    setupCanvasControls() {
        const handleJump = (e) => {
            if (e.type === 'touchstart') e.preventDefault();
            if (this.gameState === 'playing') {
                this.jump();
                if (this.isMobile) this.createTapEffect(e);
            }
            if (this.gameState === 'menu') {
                this.startGame();
            }
        };

        this.canvas.addEventListener('click', handleJump);
        this.canvas.addEventListener('touchstart', handleJump, { passive: false });

        document.addEventListener('keydown', (e) => {
            if (e.code === 'Space' || e.key === ' ') {
                e.preventDefault();
                handleJump(e);
            }
        });
    }

    createTapEffect(e) {
        let x, y;
        if (e.touches && e.touches[0]) {
            x = e.touches[0].clientX;
            y = e.touches[0].clientY;
        } else {
            x = e.clientX;
            y = e.clientY;
        }

        const effect = document.createElement('div');
        effect.style.cssText = `
            position: fixed;
            left: ${x - 25}px;
            top: ${y - 25}px;
            width: 50px;
            height: 50px;
            borderRadius: 50%;
            backgroundColor: rgba(255, 107, 107, 0.3);
            border: 2px solid rgba(255, 107, 107, 0.5);
            zIndex: 9998;
            pointerEvents: none;
            animation: tapEffect 0.5s forwards;
        `;
        document.body.appendChild(effect);
        setTimeout(() => document.body.removeChild(effect), 500);
    }

    startGame() {
        console.log('🎮 START GAME');
        this.gameState = 'playing';

        const startScreen = document.getElementById('startScreen');
        const gameOverScreen = document.getElementById('gameOverScreen');
        const menu = document.getElementById('menu');
        const gameContainer = document.getElementById('gameContainer');

        if (startScreen) startScreen.classList.add('hidden');
        if (gameOverScreen) gameOverScreen.classList.add('hidden');
        if (menu) menu.classList.add('hidden');
        if (gameContainer) gameContainer.classList.add('playing');

        this.createParticleEffect(this.player.x, this.player.y, 20, this.player.color);
        this.gameLoop();
    }

    gameOver() {
        this.gameState = 'gameover';
        this.screenShake = 5;

        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('geometryDashHighScore', this.highScore);
        }

        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOverScreen').classList.remove('hidden');
        document.getElementById('menu').classList.remove('hidden');
    }

    restartGame() {
        this.initGame();
        this.startGame();
    }

    shareScore() {
        const text = `Я набрал ${this.score} очков в Geometry Dash! Попробуй меня обыграть!`;
        if (Telegram.WebApp) {
            Telegram.WebApp.shareToStory(text, {});
        } else {
            navigator.clipboard.writeText(text).then(() => {
                alert('Счёт скопирован в буфер обмена!');
            });
        }
    }

    createParticleEffect(x, y, count, color) {
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x,
                y: y,
                size: Math.random() * 4 + 2,
                speedX: (Math.random() - 0.5) * 8,
                speedY: (Math.random() - 0.5) * 8,
                color: color,
                life: 1,
                decay: Math.random() * 0.02 + 0.01
            });
        }
    }

    createTextEffect(text, x, y, color) {
        this.effects.push({
            text: text,
            x: x,
            y: y,
            color: color,
            life: 1
        });
    }

    update() {
        if (this.gameState !== 'playing') return;

        this.player.velocityY += this.gravity;
        this.player.y += this.player.velocityY;
        this.player.rotation += this.player.velocityY * 0.5;
        this.player.rotation = Math.max(-25, Math.min(25, this.player.rotation));

        this.player.trail.push({
            x: this.player.x + this.player.width / 2,
            y: this.player.y + this.player.height / 2,
            life: 1
        });

        if (this.player.trail.length > 5) this.player.trail.shift();
        this.player.trail.forEach(point => point.life -= 0.2);
        this.player.trail = this.player.trail.filter(point => point.life > 0);

        if (this.player.y + this.player.height > this.ground.y) {
            this.player.y = this.ground.y - this.player.height;
            this.player.velocityY = 0;
            this.player.isJumping = false;
            this.player.rotation = 0;
        }

        this.obstacleTimer++;
        if (this.obstacleTimer > this.obstacleInterval) {
            this.createObstacle();
            this.obstacleTimer = 0;
            this.obstacleInterval = Math.max(40, this.obstacleInterval - 0.2);
        }

        if (Math.random() < 0.02) this.createCollectible();

        for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const obstacle = this.obstacles[i];
            obstacle.x -= this.gameSpeed;

            if (this.checkCollision(this.player, obstacle)) {
                this.gameOver();
                return;
            }

            if (obstacle.x + obstacle.width < 0) {
                this.obstacles.splice(i, 1);
                this.score += 10 * this.multiplier;
                this.combo++;
                if (this.combo % 5 === 0) {
                    this.multiplier++;
                    this.createTextEffect('COMBO x' + this.multiplier, obstacle.x, obstacle.y, '#FFD700');
                }
                this.updateScore();
                this.createParticleEffect(obstacle.x, obstacle.y, 5, obstacle.color);
            }
        }

        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const collectible = this.collectibles[i];
            collectible.x -= this.gameSpeed;
            collectible.rotation += 0.1;

            if (this.checkCollision(this.player, collectible)) {
                this.collectibles.splice(i, 1);
                this.score += 50;
                this.createTextEffect('+50', collectible.x, collectible.y, '#00FF00');
                this.createParticleEffect(collectible.x, collectible.y, 15, '#FFFF00');
                this.updateScore();
            } else if (collectible.x + collectible.width < 0) {
                this.collectibles.splice(i, 1);
            }
        }

        this.gameSpeed += 0.001;
        this.updateParticles();
        this.updateEffects();

        if (this.screenShake > 0) {
            this.screenShake *= 0.9;
            if (this.screenShake < 0.1) this.screenShake = 0;
        }
    }

    createCollectible() {
        this.collectibles.push({
            x: this.canvas.width,
            y: this.ground.y - 80,
            width: 20,
            height: 20,
            color: '#FFFF00',
            rotation: 0,
            type: 'coin'
        });
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.speedX;
            p.y += p.speedY;
            p.life -= p.decay;
            if (p.life <= 0) this.particles.splice(i, 1);
        }
    }

    updateEffects() {
        for (let i = this.effects.length - 1; i >= 0; i--) {
            const effect = this.effects[i];
            effect.life -= 0.02;
            effect.y -= 2;
            if (effect.life <= 0) this.effects.splice(i, 1);
        }
    }

    createObstacle() {
        const types = [
            { width: 35, height: 60, type: 'spike' },
            { width: 35, height: 90, type: 'spike' },
            { width: 80, height: 40, type: 'platform' }
        ];
        const type = types[Math.floor(Math.random() * types.length)];
        const theme = this.colorThemes[this.currentTheme];

        this.obstacles.push({
            x: this.canvas.width,
            y: this.ground.y - type.height,
            width: type.width,
            height: type.height,
            color: theme.secondary,
            type: type.type
        });
    }

    checkCollision(player, object) {
        return player.x < object.x + object.width &&
               player.x + player.width > object.x &&
               player.y < object.y + object.height &&
               player.y + player.height > object.y;
    }

    updateScore() {
        if (this.scoreElement) this.scoreElement.textContent = `Очки: ${this.score}`;
    }

    darkenColor(color, percent) {
        let R = parseInt(color.substring(1, 3), 16);
        let G = parseInt(color.substring(3, 5), 16);
        let B = parseInt(color.substring(5, 7), 16);
        R = Math.floor(R * (100 - percent) / 100);
        G = Math.floor(G * (100 - percent) / 100);
        B = Math.floor(B * (100 - percent) / 100);
        return `#${R.toString(16).padStart(2, '0')}${G.toString(16).padStart(2, '0')}${B.toString(16).padStart(2, '0')}`;
    }

    draw() {
        const shakeX = this.screenShake * (Math.random() - 0.5) * 10;
        const shakeY = this.screenShake * (Math.random() - 0.5) * 10;

        this.ctx.save();
        this.ctx.translate(shakeX, shakeY);

        const theme = this.colorThemes[this.currentTheme];

        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, theme.bg);
        gradient.addColorStop(1, this.darkenColor(theme.bg, 20));
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        this.ctx.fillStyle = '#FFEB3B';
        this.ctx.beginPath();
        this.ctx.arc(this.canvas.width - 80, 80, 40, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#81C784';
        this.ctx.fillRect(0, this.ground.y, this.canvas.width, this.ground.height);

        this.ctx.fillStyle = '#4CAF50';
        this.ctx.fillRect(0, this.ground.y - 10, this.canvas.width, 10);

        this.collectibles.forEach(collectible => {
            this.ctx.save();
            this.ctx.translate(collectible.x + collectible.width / 2, collectible.y + collectible.height / 2);
            this.ctx.rotate(collectible.rotation);
            this.ctx.fillStyle = collectible.color;
            this.ctx.beginPath();
            this.ctx.arc(0, 0, collectible.width / 2, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.strokeStyle = '#FFA000';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.restore();
        });

        this.obstacles.forEach(obstacle => {
            this.ctx.fillStyle = obstacle.color;
            if (obstacle.type === 'spike') {
                this.ctx.beginPath();
                this.ctx.moveTo(obstacle.x, obstacle.y + obstacle.height);
                this.ctx.lineTo(obstacle.x + obstacle.width / 2, obstacle.y);
                this.ctx.lineTo(obstacle.x + obstacle.width, obstacle.y + obstacle.height);
                this.ctx.closePath();
                this.ctx.fill();
            } else {
                this.ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            }
        });

        this.ctx.strokeStyle = theme.primary;
        this.ctx.lineWidth = 3;
        this.ctx.globalAlpha = 0.6;
        this.ctx.beginPath();
        this.player.trail.forEach((point, index) => {
            if (index === 0) {
                this.ctx.moveTo(point.x, point.y);
            } else {
                this.ctx.lineTo(point.x, point.y);
            }
        });
        this.ctx.stroke();
        this.ctx.globalAlpha = 1;

        this.ctx.save();
        this.ctx.translate(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2);
        this.ctx.rotate(this.player.rotation * Math.PI / 180);
        this.ctx.scale(this.player.scale, this.player.scale);

        const playerGradient = this.ctx.createLinearGradient(
            -this.player.width / 2, -this.player.height / 2,
            this.player.width / 2, this.player.height / 2
        );
        playerGradient.addColorStop(0, theme.primary);
        playerGradient.addColorStop(1, this.darkenColor(theme.primary, 20));
        this.ctx.fillStyle = playerGradient;
        this.ctx.fillRect(-this.player.width / 2, -this.player.height / 2, this.player.width, this.player.height);

        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.fillRect(-this.player.width / 4, -this.player.height / 4, 8, 8);
        this.ctx.fillRect(this.player.width / 4 - 8, -this.player.height / 4, 8, 8);

        this.ctx.fillStyle = '#000000';
        this.ctx.fillRect(-this.player.width / 4 + 2, -this.player.height / 4 + 2, 4, 4);
        this.ctx.fillRect(this.player.width / 4 - 6, -this.player.height / 4 + 2, 4, 4);

        this.ctx.restore();

        this.particles.forEach(p => {
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        this.ctx.globalAlpha = 1;

        this.effects.forEach(effect => {
            this.ctx.globalAlpha = effect.life;
            this.ctx.fillStyle = effect.color;
            this.ctx.font = 'bold 20px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(effect.text, effect.x, effect.y);
        });
        this.ctx.globalAlpha = 1;

        this.ctx.restore();
    }

    gameLoop() {
        if (this.gameState === 'playing') {
            this.update();
            this.draw();
            requestAnimationFrame(() => this.gameLoop());
        }
    }

    playSound(name) {
        // В данной версии аудио отключено — можно добавить позже
    }
}

function initializeGame() {
    console.log('🚀 INITIALIZING GAME...');
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.game = new GeometryDash();
        });
    } else {
        window.game = new GeometryDash();
    }
}

console.log('🎮 Geometry Dash Mobile Ultimate - Loading...');
initializeGame();