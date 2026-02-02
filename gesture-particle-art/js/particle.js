// 粒子类
class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
        this.size = Math.random() * 3 + 1;
        this.life = 1;
        this.decay = Math.random() * 0.02 + 0.005;
        this.hue = Math.random() * 60 + 180; // 青色到蓝色范围
        this.alpha = 1;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.1;
    }

    update(forceX, forceY, gesture) {
        // 根据手势应用不同的力
        if (gesture === 'palm') {
            // 掌心 - 吸引
            const dx = forceX - this.x;
            const dy = forceY - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance > 0) {
                const force = 50 / (distance + 1);
                this.vx += (dx / distance) * force * 0.01;
                this.vy += (dy / distance) * force * 0.01;
            }
        } else if (gesture === 'fist') {
            // 拳头 - 排斥
            const dx = forceX - this.x;
            const dy = forceY - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            if (distance > 0 && distance < 200) {
                const force = 100 / (distance + 1);
                this.vx -= (dx / distance) * force * 0.01;
                this.vy -= (dy / distance) * force * 0.01;
            }
        } else if (gesture === 'finger') {
            // 手指 - 旋转
            this.rotationSpeed = 0.2;
            this.rotation += this.rotationSpeed;

            const dx = this.x - forceX;
            const dy = this.y - forceY;
            const angle = Math.atan2(dy, dx) + Math.PI / 2;
            this.vx += Math.cos(angle) * 0.5;
            this.vy += Math.sin(angle) * 0.5;
        } else if (gesture === 'v') {
            // V字 - 变色
            this.hue = (this.hue + 2) % 360;
            if (this.hue < 120 || this.hue > 280) {
                this.hue = 180 + Math.random() * 60;
            }
        } else if (gesture === 'ok') {
            // OK - 重组
            const centerX = forceX;
            const centerY = forceY;
            const angle = Math.atan2(this.y - centerY, this.x - centerX);
            const radius = Math.sqrt(Math.pow(this.x - centerX, 2) + Math.pow(this.y - centerY, 2));

            const targetX = centerX + Math.cos(angle) * 150;
            const targetY = centerY + Math.sin(angle) * 150;

            this.vx += (targetX - this.x) * 0.001;
            this.vy += (targetY - this.y) * 0.001;
        }

        // 阻尼
        this.vx *= 0.98;
        this.vy *= 0.98;

        // 更新位置
        this.x += this.vx;
        this.y += this.vy;

        // 边界反弹
        if (this.x < 0 || this.x > window.innerWidth) {
            this.vx *= -0.8;
            this.x = Math.max(0, Math.min(window.innerWidth, this.x));
        }
        if (this.y < 0 || this.y > window.innerHeight) {
            this.vy *= -0.8;
            this.y = Math.max(0, Math.min(window.innerHeight, this.y));
        }

        // 生命衰减
        this.life -= this.decay;
        this.alpha = Math.max(0, this.life);

        return this.life > 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = `hsl(${this.hue}, 100%, 50%)`;
        ctx.shadowBlur = 5;  // 减少shadowBlur以提升性能（从20降到5）
        ctx.shadowColor = `hsl(${this.hue}, 100%, 50%)`;
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.fillRect(-this.size/2, -this.size/2, this.size, this.size);
        ctx.restore();
    }
}

// 粒子系统管理器
class ParticleSystem {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;
        this.particles = [];
        this.maxParticles = 500;
    }

    init() {
        this.particles = [];
        for (let i = 0; i < this.maxParticles; i++) {
            this.particles.push(new Particle(
                Math.random() * this.canvas.width,
                Math.random() * this.canvas.height
            ));
        }
    }

    updateAndDraw(forceX, forceY, gesture) {
        // 清空画布
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // 更新和绘制粒子
        this.particles = this.particles.filter(particle => {
            const alive = particle.update(forceX, forceY, gesture);
            if (alive) {
                particle.draw(this.ctx);
            }
            return alive;
        });

        // 补充新粒子
        while (this.particles.length < this.maxParticles) {
            this.particles.push(new Particle(
                Math.random() * this.canvas.width,
                Math.random() * this.canvas.height
            ));
        }
    }

    getParticleCount() {
        return this.particles.length;
    }

    reset() {
        this.init();
    }
}