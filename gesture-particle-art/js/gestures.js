// 手势识别器
class GestureRecognizer {
    constructor(videoCanvas, videoElement) {
        this.videoCanvas = videoCanvas;
        this.videoCtx = videoCanvas.getContext('2d');
        this.videoElement = videoElement;
        this.forceX = 0;
        this.forceY = 0;
        this.currentGesture = 'none';
        this.targetGesture = 'none';
        this.fingerCount = 0;
        this.debugMode = false;  // 关闭调试模式以提升性能

        // 手势稳定性检测
        this.gestureHistory = [];  // 存储最近的手势识别结果
        this.maxHistoryLength = 5;  // 历史记录最大长度
        this.stableThreshold = 0.6;  // 稳定性阈值（60%以上一致才认为是稳定手势）
    }

    onHandsResults(results) {
        // 调试日志
        if (this.debugMode) {
            console.log('--- 手势检测帧 ---');
            console.log('视频尺寸:', this.videoElement.videoWidth, 'x', this.videoElement.videoHeight);
            console.log('Canvas尺寸:', this.videoCanvas.width, 'x', this.videoCanvas.height);
        }

        // 计算视频缩放比例，保持宽高比并覆盖整个canvas
        const videoRatio = this.videoElement.videoWidth / this.videoElement.videoHeight;
        const canvasRatio = this.videoCanvas.width / this.videoCanvas.height;
        let drawWidth, drawHeight, offsetX, offsetY;

        if (canvasRatio > videoRatio) {
            drawWidth = this.videoCanvas.width;
            drawHeight = drawWidth / videoRatio;
            offsetX = 0;
            offsetY = (this.videoCanvas.height - drawHeight) / 2;
        } else {
            drawHeight = this.videoCanvas.height;
            drawWidth = drawHeight * videoRatio;
            offsetX = (this.videoCanvas.width - drawWidth) / 2;
            offsetY = 0;
        }

        if (this.debugMode) {
            console.log('视频缩放: 宽=' + drawWidth + ', 高=' + drawHeight + ', 偏移=(', + offsetX + ',' + offsetY + ')');
        }

        // 绘制视频帧到canvas（镜像）
        this.videoCtx.save();
        this.videoCtx.translate(this.videoCanvas.width, 0);
        this.videoCtx.scale(-1, 1);
        this.videoCtx.drawImage(
            this.videoElement,
            offsetX, offsetY,
            drawWidth, drawHeight
        );
        this.videoCtx.restore();

        // 添加半透明遮罩增强骨骼可见性
        this.videoCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        this.videoCtx.fillRect(0, 0, this.videoCanvas.width, this.videoCanvas.height);

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];

            if (this.debugMode) {
                console.log('✓ 检测到手部，关键点数量:', landmarks.length);
                console.log('手部关键点示例 - 拇指尖:', landmarks[4].toFixed(3), '食指尖:', landmarks[8].toFixed(3));
            }

            // 绘制手部骨骼
            window.drawConnectors(this.videoCtx, landmarks, window.HAND_CONNECTIONS,
                {color: '#00ffff', lineWidth: 3});
            window.drawLandmarks(this.videoCtx, landmarks,
                {color: '#00ffff', lineWidth: 2, radius: 4});

            // 计算手心位置
            const palmCenter = this.calculatePalmCenter(landmarks);
            this.forceX = palmCenter.x * this.videoCanvas.width;
            this.forceY = palmCenter.y * this.videoCanvas.height;

            if (this.debugMode) {
                console.log('手心位置: (' + this.forceX.toFixed(0) + ', ' + this.forceY.toFixed(0) + ')');
            }

            // 计算手指数量
            this.fingerCount = this.countFingers(landmarks);

            // 识别手势
            const recognizedGesture = this.recognizeGesture(landmarks);

            // 添加到历史记录
            this.gestureHistory.push(recognizedGesture);
            if (this.gestureHistory.length > this.maxHistoryLength) {
                this.gestureHistory.shift();
            }

            // 使用稳定性检测来确定最终手势
            this.targetGesture = this.getStableGesture();

            if (this.debugMode) {
                console.log('识别的手势:', recognizedGesture);
                console.log('稳定后的手势:', this.targetGesture);
                console.log('手势历史:', this.gestureHistory);
            }
        } else {
            if (this.debugMode) {
                console.log('✗ 未检测到手部');
            }
            this.targetGesture = 'none';
            this.fingerCount = 0;
            this.forceX = this.videoCanvas.width / 2;
            this.forceY = this.videoCanvas.height / 2;
        }
    }

    calculatePalmCenter(landmarks) {
        // 使用手掌中心点的平均位置
        const palmPoints = [0, 1, 2, 5, 9, 13, 17]; // 手掌关键点
        let sumX = 0, sumY = 0;

        palmPoints.forEach(pointIndex => {
            sumX += landmarks[pointIndex].x;
            sumY += landmarks[pointIndex].y;
        });

        return {
            x: sumX / palmPoints.length,
            y: sumY / palmPoints.length
        };
    }

    recognizeGesture(landmarks) {
        const fingers = this.countFingers(landmarks);

        // 首先检查特殊手势
        if (this.checkOKGesture(landmarks)) {
            return 'ok';
        }

        if (fingers === 2 && this.checkVGesture(landmarks)) {
            return 'v';
        }

        if (fingers === 2 && this.checkIndexMiddleUp(landmarks)) {
            return 'v'; // 也是V手势
        }

        // 基于手指数量的基本识别
        const gestureMap = {0: 'fist', 1: 'finger', 2: 'v', 3: 'finger', 4: 'finger', 5: 'palm'};
        let gesture = gestureMap[fingers] || 'finger';

        // 对于1个手指的情况，进一步判断是否是食指
        if (fingers === 1) {
            if (this.isIndexExtended(landmarks)) {
                gesture = 'finger';
            }
        }

        // 对于5个手指，确认为手掌
        if (fingers === 5) {
            gesture = 'palm';
        }

        return gesture;
    }

    // 检查食指是否伸直
    isIndexExtended(landmarks) {
        const [mcp, pip, dip, tip] = [5, 6, 7, 8].map(i => landmarks[i]);
        return this.isFingerExtended(mcp, pip, dip, tip);
    }

    // 检查食指和中指是否伸直
    checkIndexMiddleUp(landmarks) {
        const indexMcp = landmarks[5], indexPip = landmarks[6], indexDip = landmarks[7], indexTip = landmarks[8];
        const middleMcp = landmarks[9], middlePip = landmarks[10], middleDip = landmarks[11], middleTip = landmarks[12];
        const ringMcp = landmarks[13], ringPip = landmarks[14], ringDip = landmarks[15], ringTip = landmarks[16];

        const indexExtended = this.isFingerExtended(indexMcp, indexPip, indexDip, indexTip);
        const middleExtended = this.isFingerExtended(middleMcp, middlePip, middleDip, middleTip);
        const ringCurled = !this.isFingerExtended(ringMcp, ringPip, ringDip, ringTip);

        return indexExtended && middleExtended && ringCurled;
    }

    countFingers(landmarks) {
        let fingers = 0;

        // 检查拇指 - 使用IP和MCP关节的角度判断
        const thumbTip = landmarks[4];
        const thumbIP = landmarks[3];
        const thumbMCP = landmarks[2];
        const thumbCMC = landmarks[1];

        // 拇指伸直判断：检查IP和MCP关节是否形成直线
        const thumbExtended1 = this.isFingerExtended(thumbCMC, thumbMCP, thumbIP, thumbTip);

        if (thumbExtended1) {
            fingers++;
        }

        // 检查其他四指（食指、中指、无名指、小指）
        const fingerIndices = [
            [5, 6, 7, 8],   // 食指: MCP, PIP, DIP, tip
            [9, 10, 11, 12], // 中指
            [13, 14, 15, 16], // 无名指
            [17, 18, 19, 20]  // 小指
        ];

        for (const finger of fingerIndices) {
            const [mcp, pip, dip, tip] = finger;
            const extended = this.isFingerExtended(
                landmarks[mcp],
                landmarks[pip],
                landmarks[dip],
                landmarks[tip]
            );
            if (extended) {
                fingers++;
            }
        }

        return fingers;
    }

    // 判断手指是否伸直 - 基于关节角度
    isFingerExtended(mcp, pip, dip, tip) {
        // 计算三个向量
        const v1 = { x: pip.x - mcp.x, y: pip.y - mcp.y };
        const v2 = { x: dip.x - pip.x, y: dip.y - pip.y };
        const v3 = { x: tip.x - dip.x, y: tip.y - dip.y };

        // 计算相邻关节之间的角度
        const angle1 = this.calculateAngle(v1, v2);  // MCP-PIP-DIP角度
        const angle2 = this.calculateAngle(v2, v3);  // PIP-DIP-TIP角度

        // 手指伸直的条件：两个角度都接近180度（接近直线）
        const angleThreshold = 150; // 角度阈值（度）
        const isExtended = angle1 > angleThreshold && angle2 > angleThreshold;

        return isExtended;
    }

    // 计算两个向量之间的角度（度）
    calculateAngle(v1, v2) {
        const dot = v1.x * v2.x + v1.y * v2.y;
        const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
        const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);

        if (mag1 === 0 || mag2 === 0) return 0;

        const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
        const angle = Math.acos(cosAngle) * 180 / Math.PI;

        return angle;
    }

    distance(point1, point2) {
        return Math.sqrt(
            Math.pow(point1.x - point2.x, 2) +
            Math.pow(point1.y - point2.y, 2)
        );
    }

    checkVGesture(landmarks) {
        // 使用关节角度判断手指是否伸直
        const indexMcp = landmarks[5], indexPip = landmarks[6], indexDip = landmarks[7], indexTip = landmarks[8];
        const middleMcp = landmarks[9], middlePip = landmarks[10], middleDip = landmarks[11], middleTip = landmarks[12];
        const ringMcp = landmarks[13], ringPip = landmarks[14], ringDip = landmarks[15], ringTip = landmarks[16];
        const pinkyMcp = landmarks[17], pinkyPip = landmarks[18], pinkyDip = landmarks[19], pinkyTip = landmarks[20];

        // 检查食指和中指伸直
        const indexExtended = this.isFingerExtended(indexMcp, indexPip, indexDip, indexTip);
        const middleExtended = this.isFingerExtended(middleMcp, middlePip, middleDip, middleTip);

        // 检查无名指和小指弯曲
        const ringCurled = !this.isFingerExtended(ringMcp, ringPip, ringDip, ringTip);
        const pinkyCurled = !this.isFingerExtended(pinkyMcp, pinkyPip, pinkyDip, pinkyTip);

        // 检查拇指是否弯曲（V手势通常拇指也弯曲）
        const thumbMcp = landmarks[2], thumbIp = landmarks[3], thumbTip = landmarks[4], thumbCmc = landmarks[1];
        const thumbCurled = !this.isFingerExtended(thumbCmc, thumbMcp, thumbIp, thumbTip);

        // 检查食指和中指之间的距离（应有一定的分离度）
        const indexMiddleDistance = this.distance(indexTip, middleTip);
        const fingerSpread = indexMiddleDistance > 0.1; // 手指应有一定张开度

        return indexExtended && middleExtended && ringCurled && pinkyCurled && fingerSpread;
    }

    checkOKGesture(landmarks) {
        // 检查拇指和食指指尖靠近形成圆圈
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];

        // 计算拇指和食指指尖的距离
        const tipDistance = this.distance(thumbTip, indexTip);

        // OK手势：拇指和食指指尖距离很近
        const tipsClose = tipDistance < 0.08; // 增加阈值到0.08以提供更好的容错

        // 检查食指是否弯曲 - 使用关节角度判断
        const indexMcp = landmarks[5], indexPip = landmarks[6], indexDip = landmarks[7];
        const indexCurled = !this.isFingerExtended(indexMcp, indexPip, indexDip, indexTip);

        // 检查其他手指是否伸直（OK手势通常是拇指食指接触，其他手指伸直）
        const middleMcp = landmarks[9], middlePip = landmarks[10], middleDip = landmarks[11];
        const middleExtended = this.isFingerExtended(middleMcp, middlePip, middleDip, middleTip);

        // 确保食指确实指向拇指指尖
        const thumbMcp = landmarks[2], thumbIp = landmarks[3], thumbCmc = landmarks[1];
        const thumbCurled = !this.isFingerExtended(thumbCmc, thumbMcp, thumbIp, thumbTip);

        // OK手势的核心特征：拇指和食指指尖靠近，食指弯曲，拇指弯曲
        return tipsClose && indexCurled && thumbCurled;
    }

    smoothGestureTransition() {
        const transitionSpeed = 0.1;
        if (Math.abs(this.currentGesture.charCodeAt(0) - this.targetGesture.charCodeAt(0)) > 10) {
            this.currentGesture = this.targetGesture;
        } else {
            const gestureMap = {'none': 0, 'palm': 1, 'fist': 2, 'finger': 3, 'v': 4, 'ok': 5};
            const current = gestureMap[this.currentGesture] || 0;
            const target = gestureMap[this.targetGesture] || 0;
            const smoothed = current + (target - current) * transitionSpeed;

            Object.keys(gestureMap).forEach(gesture => {
                if (Math.abs(gestureMap[gesture] - smoothed) < 0.5) {
                    this.currentGesture = gesture;
                }
            });
        }
    }

    getCurrentGesture() {
        this.smoothGestureTransition();
        return this.currentGesture;
    }

    getForcePosition() {
        return { x: this.forceX, y: this.forceY };
    }

    getFingerCount() {
        return this.fingerCount;
    }

    // 基于历史记录获取稳定的手势
    getStableGesture() {
        if (this.gestureHistory.length === 0) {
            return 'none';
        }

        // 统计每个手势出现的次数
        const gestureCounts = {};
        for (const gesture of this.gestureHistory) {
            gestureCounts[gesture] = (gestureCounts[gesture] || 0) + 1;
        }

        // 找到出现次数最多的手势
        let maxCount = 0;
        let mostFrequentGesture = 'none';

        for (const [gesture, count] of Object.entries(gestureCounts)) {
            if (count > maxCount) {
                maxCount = count;
                mostFrequentGesture = gesture;
            }
        }

        // 如果最频繁的手势出现次数达到阈值，返回它
        const totalRecords = this.gestureHistory.length;
        const stability = maxCount / totalRecords;

        if (stability >= this.stableThreshold) {
            return mostFrequentGesture;
        }

        // 如果没有足够稳定的手势，返回当前目标手势
        return this.targetGesture || 'none';
    }
}