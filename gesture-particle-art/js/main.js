// 主应用程序
class App {
    constructor() {
        this.particleCanvas = document.getElementById('particleCanvas');
        this.videoCanvas = document.getElementById('videoCanvas');
        this.ctx = this.particleCanvas.getContext('2d');
        this.videoElement = document.getElementById('video');

        this.isPaused = false;
        this.lastTime = 0;
        this.frameCount = 0;
        this.fps = 0;

        this.particleSystem = null;
        this.gestureRecognizer = null;
        this.hands = null;

        this.init();
    }

    init() {
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // 初始化粒子系统
        this.particleSystem = new ParticleSystem(this.particleCanvas, this.ctx);
        this.particleSystem.init();

        // 初始化手势识别器
        this.gestureRecognizer = new GestureRecognizer(this.videoCanvas, this.videoElement);

        // 设置MediaPipe Hands（但不自动启动摄像头）
        this.setupMediaPipe();

        // 开始动画循环
        this.animate(0);
    }

    startCamera() {
        this.initCamera();
        document.getElementById('startBtn').style.display = 'none';
    }

    resizeCanvas() {
        this.particleCanvas.width = window.innerWidth;
        this.particleCanvas.height = window.innerHeight;
        this.videoCanvas.width = window.innerWidth;
        this.videoCanvas.height = window.innerHeight;
    }

    setupMediaPipe() {
        const statusEl = document.getElementById('modelStatus');
        statusEl.textContent = '加载模型中...';
        statusEl.style.color = '#ffff00';

        // 禁用 MediaPipe 的详细日志
        if (typeof window.__MEDIAROOT__ !== 'undefined') {
            window.__MEDIAROOT__.LogMessage = () => {};
        }

        // 创建Hands实例 - 使用 unpkg CDN
        this.hands = new window.Hands({
            locateFile: (file) => {
                return `https://unpkg.com/@mediapipe/hands/${file}`;
            }
        });

        // 设置选项
        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        // 监听模型初始化完成事件
        this.hands.onResults((results) => {
            if (statusEl.textContent === '摄像头已连接') {
                statusEl.textContent = '已就绪';
                statusEl.style.color = '#00ff00';
                console.log('✓ 手势识别已启动');
            }

            this.gestureRecognizer.onHandsResults(results);
            this.updateUI();
        });

        // 等待模型初始化完成
        this.hands.initialize()
            .then(() => {
                console.log('✓ MediaPipe 模型加载完成');
                statusEl.textContent = '模型已就绪';
                statusEl.style.color = '#00ff00';
                this.modelInitialized = true;
            })
            .catch((error) => {
                console.error('✗ MediaPipe 初始化失败:', error);
                statusEl.textContent = '模型加载失败';
                statusEl.style.color = '#ff0000';
            });
    }

    async initCamera() {
        console.log('正在请求摄像头权限...');
        document.getElementById('modelStatus').textContent = '请求权限...';
        document.getElementById('modelStatus').style.color = '#ffff00';

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: 'user'
                }
            });

            this.videoElement.srcObject = stream;
            await this.videoElement.play();

            console.log('✓ 摄像头已启动，视频尺寸:', this.videoElement.videoWidth, 'x', this.videoElement.videoHeight);
            this.cameraInitialized = true;
            document.getElementById('modelStatus').textContent = '摄像头已连接';
            document.getElementById('modelStatus').style.color = '#00ff00';

            // 开始发送帧到MediaPipe
            this.startProcessing();

        } catch (error) {
            console.error('✗ 摄像头启动失败:', error);
            document.getElementById('modelStatus').textContent = '摄像头错误';
            document.getElementById('modelStatus').style.color = '#ff0000';

            if (error.name === 'NotAllowedError') {
                alert('无法访问摄像头，请在浏览器设置中允许摄像头权限后刷新页面');
            } else if (error.name === 'NotFoundError') {
                alert('未找到摄像头设备，请检查摄像头连接');
            }
        }
    }

    startProcessing() {
        const processFrame = async () => {
            if (this.videoElement.readyState >= 2) {
                await this.hands.send({image: this.videoElement});
            }
            requestAnimationFrame(processFrame);
        };
        processFrame();
    }

    updateUI() {
        const gesture = this.gestureRecognizer.getCurrentGesture();
        const fingerCount = this.gestureRecognizer.getFingerCount();

        document.getElementById('gestureType').textContent = gesture;
        document.getElementById('fingerCount').textContent = fingerCount;
        document.getElementById('particleCount').textContent = this.particleSystem.getParticleCount();

        // 更新检测状态
        const statusElement = document.getElementById('detectionStatus');
        if (gesture === 'none') {
            statusElement.textContent = '未检测';
            statusElement.style.color = '#ff6666';
        } else {
            statusElement.textContent = '已检测';
            statusElement.style.color = '#00ff00';
        }
    }

    drawForceField() {
        const gesture = this.gestureRecognizer.getCurrentGesture();
        const force = this.gestureRecognizer.getForcePosition();

        this.ctx.save();
        this.ctx.globalAlpha = 0.3;

        if (gesture === 'palm') {
            // 吸引力场 - 绿色螺旋
            this.ctx.strokeStyle = '#00ff00';
            this.ctx.lineWidth = 2;
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = '#00ff00';

            for (let i = 0; i < 3; i++) {
                this.ctx.beginPath();
                for (let angle = 0; angle < Math.PI * 4; angle += 0.1) {
                    const radius = angle * 10;
                    const x = force.x + Math.cos(angle + i * Math.PI * 2 / 3) * radius;
                    const y = force.y + Math.sin(angle + i * Math.PI * 2 / 3) * radius;
                    if (angle === 0) {
                        this.ctx.moveTo(x, y);
                    } else {
                        this.ctx.lineTo(x, y);
                    }
                }
                this.ctx.stroke();
            }
        } else if (gesture === 'fist') {
            // 排斥力场 - 红色冲击波
            this.ctx.strokeStyle = '#ff0000';
            this.ctx.lineWidth = 3;
            this.ctx.shadowBlur = 30;
            this.ctx.shadowColor = '#ff0000';

            for (let i = 1; i <= 5; i++) {
                this.ctx.beginPath();
                this.ctx.arc(force.x, force.y, i * 40, 0, Math.PI * 2);
                this.ctx.stroke();
            }
        } else if (gesture === 'finger') {
            // 旋转力场 - 蓝色涡流
            this.ctx.strokeStyle = '#0080ff';
            this.ctx.lineWidth = 2;
            this.ctx.shadowBlur = 25;
            this.ctx.shadowColor = '#0080ff';

            for (let i = 0; i < 8; i++) {
                const startAngle = (i * Math.PI / 4) + Date.now() * 0.001;
                this.ctx.beginPath();
                this.ctx.arc(force.x, force.y, 80 + i * 20, startAngle, startAngle + Math.PI / 2);
                this.ctx.stroke();
            }
        } else if (gesture === 'v') {
            // 变色力场 - 彩虹效果
            const gradient = this.ctx.createRadialGradient(force.x, force.y, 0, force.x, force.y, 100);
            gradient.addColorStop(0, 'rgba(255, 0, 255, 0.5)');
            gradient.addColorStop(0.5, 'rgba(0, 255, 255, 0.3)');
            gradient.addColorStop(1, 'rgba(255, 255, 0, 0.1)');

            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.arc(force.x, force.y, 100, 0, Math.PI * 2);
            this.ctx.fill();
        } else if (gesture === 'ok') {
            // 重组力场 - 紫色网格
            this.ctx.strokeStyle = '#ff00ff';
            this.ctx.lineWidth = 1;
            this.ctx.shadowBlur = 20;
            this.ctx.shadowColor = '#ff00ff';

            const gridSize = 20;
            for (let x = force.x - 150; x <= force.x + 150; x += gridSize) {
                this.ctx.beginPath();
                this.ctx.moveTo(x, force.y - 150);
                this.ctx.lineTo(x, force.y + 150);
                this.ctx.stroke();
            }
            for (let y = force.y - 150; y <= force.y + 150; y += gridSize) {
                this.ctx.beginPath();
                this.ctx.moveTo(force.x - 150, y);
                this.ctx.lineTo(force.x + 150, y);
                this.ctx.stroke();
            }
        }

        this.ctx.restore();
    }

    animate(currentTime) {
        if (!this.isPaused) {
            // 计算FPS
            this.frameCount++;
            if (currentTime - this.lastTime >= 1000) {
                this.fps = this.frameCount;
                this.frameCount = 0;
                this.lastTime = currentTime;
                document.getElementById('fps').textContent = this.fps;
            }

            // 获取手势和力场位置
            const gesture = this.gestureRecognizer.getCurrentGesture();
            const force = this.gestureRecognizer.getForcePosition();

            // 更新和绘制粒子
            this.particleSystem.updateAndDraw(force.x, force.y, gesture);

            // 绘制力场效果
            this.drawForceField();
        }

        requestAnimationFrame((time) => this.animate(time));
    }

    togglePause() {
        this.isPaused = !this.isPaused;
    }

    resetParticles() {
        this.particleSystem.reset();
    }
}

// 全局控制函数
let app;

function startCamera() {
    app.startCamera();
}

function togglePause() {
    app.togglePause();
}

function resetParticles() {
    app.resetParticles();
}

// 启动应用
window.addEventListener('load', () => {
    app = new App();
});