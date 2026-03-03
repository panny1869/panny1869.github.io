// 全局变量
let currentVideoFile = null;
let currentVideoFileName = '';
let currentPlatform = '';
let currentGifBlob = null;
let currentFirstFrameBlob = null; // 存储第一帧PNG
let currentFps = 0.17;
let currentFrameSkip = 2; // 抽帧间隔，1表示不跳帧，2表示每隔1帧抽取1帧
let currentPlaybackSpeed = 1.4; // 播放速度倍率，1.0表示正常速度
let videoElement = null;
let currentMode = 'theme'; // 当前模式：theme 或 suit
let currentSuitVideoBlob = null; // 存储套装视频Blob
let isSuitVideo = false; // 是否为套装视频（文件名包含"9"）

// DOM元素
const uploadArea = document.getElementById('uploadArea');
const videoInput = document.getElementById('videoInput');
const selectFileBtn = document.getElementById('selectFileBtn');
const videoPreviewSection = document.getElementById('videoPreviewSection');
const videoPreview = document.getElementById('videoPreview');
const videoInfo = document.getElementById('videoInfo');
const platformButtons = document.getElementById('platformButtons');
const androidBtn = document.getElementById('androidBtn');
const iosBtn = document.getElementById('iosBtn');
const progressSection = document.getElementById('progressSection');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');
const gifPreviewSection = document.getElementById('gifPreviewSection');
const gifPreview = document.getElementById('gifPreview');
const gifSize = document.getElementById('gifSize');
const gifFileSize = document.getElementById('gifFileSize');
const currentFpsDisplay = document.getElementById('currentFps');
const currentFrameSkipDisplay = document.getElementById('currentFrameSkip');
const currentPlaybackSpeedDisplay = document.getElementById('currentPlaybackSpeed');
const fpsInput = document.getElementById('fpsInput');
const frameSkipInput = document.getElementById('frameSkipInput');
const playbackSpeedInput = document.getElementById('playbackSpeedInput');
const applyFpsBtn = document.getElementById('applyFpsBtn');
const downloadBtn = document.getElementById('downloadBtn');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');

// 模式选择元素
const themeMode = document.getElementById('themeMode');
const suitMode = document.getElementById('suitMode');

// 套装视频相关元素
const suitVideoButtons = document.getElementById('suitVideoButtons');
const convertSuitVideoBtn = document.getElementById('convertSuitVideoBtn');
const suitProgressSection = document.getElementById('suitProgressSection');
const suitProgressBar = document.getElementById('suitProgressBar');
const suitProgressText = document.getElementById('suitProgressText');
const suitVideoPreviewSection = document.getElementById('suitVideoPreviewSection');
const suitVideoPreview = document.getElementById('suitVideoPreview');
const suitVideoSize = document.getElementById('suitVideoSize');
const suitVideoFileSize = document.getElementById('suitVideoFileSize');
const downloadSuitVideoBtn = document.getElementById('downloadSuitVideoBtn');

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    initEventListeners();
    console.log('页面加载完成，GIF转换工具已就绪');
});

// 初始化事件监听器
function initEventListeners() {
    // 模式选择
    themeMode.addEventListener('change', () => {
        currentMode = 'theme';
        console.log('切换到主题模式');
        // 如果已经上传了视频，重新识别
        if (currentVideoFile) {
            refreshVideoMode();
        }
    });

    suitMode.addEventListener('change', () => {
        currentMode = 'suit';
        console.log('切换到套装模式');
        // 如果已经上传了视频，重新识别
        if (currentVideoFile) {
            refreshVideoMode();
        }
    });

    // 文件选择按钮
    selectFileBtn.addEventListener('click', () => {
        videoInput.click();
    });

    // 文件输入变化
    videoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleVideoFile(file);
        }
    });

    // 拖拽上传
    uploadArea.addEventListener('click', () => {
        videoInput.click();
    });

    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('drag-over');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('drag-over');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('drag-over');
        
        const file = e.dataTransfer.files[0];
        if (file && file.type.startsWith('video/')) {
            handleVideoFile(file);
        } else {
            showError('请上传视频文件');
        }
    });

    // 平台选择按钮
    androidBtn.addEventListener('click', () => {
        convertToGif('android');
    });

    iosBtn.addEventListener('click', () => {
        convertToGif('ios');
    });

    // 帧率控制
    applyFpsBtn.addEventListener('click', () => {
        const newFps = parseFloat(fpsInput.value);
        const newFrameSkip = parseInt(frameSkipInput.value);
        const newPlaybackSpeed = parseFloat(playbackSpeedInput.value);
        
        if (newFps >= 0.05 && newFps <= 1) {
            currentFps = newFps;
        } else {
            showError('帧率必须在0.05到1之间');
            return;
        }
        
        if (newFrameSkip >= 1 && newFrameSkip <= 10) {
            currentFrameSkip = newFrameSkip;
        } else {
            showError('抽帧间隔必须在1到10之间');
            return;
        }
        
        if (newPlaybackSpeed >= 0.1 && newPlaybackSpeed <= 5) {
            currentPlaybackSpeed = newPlaybackSpeed;
        } else {
            showError('播放速度必须在0.1到5之间');
            return;
        }
        
        convertToGif(currentPlatform);
    });

    // 下载按钮
    downloadBtn.addEventListener('click', () => {
        downloadGif();
    });

    // 套装视频转化按钮
    convertSuitVideoBtn.addEventListener('click', () => {
        convertSuitVideo();
    });

    // 下载套装视频按钮
    downloadSuitVideoBtn.addEventListener('click', () => {
        downloadSuitVideo();
    });
}

// 处理视频文件
function handleVideoFile(file) {
    if (!file.type.startsWith('video/')) {
        showError('请选择视频文件');
        return;
    }

    currentVideoFile = file;
    currentVideoFileName = file.name;
    currentFirstFrameBlob = null; // 重置第一帧PNG
    currentSuitVideoBlob = null; // 重置套装视频
    
    // 判断是否为套装视频（文件名包含"9"）
    isSuitVideo = file.name.includes('9');
    
    // 显示视频预览
    const url = URL.createObjectURL(file);
    videoPreview.src = url;
    
    // 获取视频信息
    videoPreview.onloadedmetadata = () => {
        const duration = Math.round(videoPreview.duration);
        const width = videoPreview.videoWidth;
        const height = videoPreview.videoHeight;
        const size = (file.size / 1024 / 1024).toFixed(2);
        
        videoInfo.innerHTML = `
            <p>文件名: ${file.name}</p>
            <p>尺寸: ${width}×${height} | 时长: ${duration}秒 | 大小: ${size}MB</p>
        `;
    };
    
    // 显示相关区域
    videoPreviewSection.classList.remove('hidden');
    videoPreviewSection.classList.add('fade-in');
    platformButtons.classList.remove('hidden');
    platformButtons.classList.add('fade-in');
    
    // 根据模式和文件名显示套装视频按钮
    if (currentMode === 'suit' && isSuitVideo) {
        suitVideoButtons.classList.remove('hidden');
        suitVideoButtons.classList.add('fade-in');
        console.log('检测到套装视频（文件名包含"9"），显示套装视频转化按钮');
    } else {
        suitVideoButtons.classList.add('hidden');
    }
    
    // 隐藏之前的预览
    gifPreviewSection.classList.add('hidden');
    suitVideoPreviewSection.classList.add('hidden');
    hideError();
}

// 转换为GIF
async function convertToGif(platform) {
    if (!currentVideoFile) {
        showError('请先上传视频文件');
        return;
    }

    currentPlatform = platform;
    
    // 设置尺寸
    let width, height;
    if (platform === 'android') {
        width = 364;
        height = 285;
    } else {
        width = 364;
        height = 274;
    }

    let video = null;
    let videoUrl = null;
    
    try {
        // 显示进度
        progressSection.classList.remove('hidden');
        updateProgress(0, '准备转换...');
        
        // 禁用按钮
        androidBtn.disabled = true;
        iosBtn.disabled = true;
        applyFpsBtn.disabled = true;

        // 检查gifshot库是否加载
        if (typeof gifshot === 'undefined') {
            throw new Error('GIF库未加载，请刷新页面重试');
        }

        // 创建临时视频元素用于帧提取
        updateProgress(10, '加载视频...');
        video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.crossOrigin = 'anonymous';
        
        // 将视频添加到DOM中
        video.style.position = 'absolute';
        video.style.left = '-9999px';
        video.style.opacity = '0';
        document.body.appendChild(video);
        
        videoUrl = URL.createObjectURL(currentVideoFile);
        video.src = videoUrl;
        
        // 等待视频加载
        await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('视频加载超时（30秒），请尝试较小的视频文件'));
            }, 30000);
            
            const onLoadedData = () => {
                clearTimeout(timeout);
                video.removeEventListener('loadeddata', onLoadedData);
                video.removeEventListener('error', onError);
                console.log('视频加载成功，时长:', video.duration, '秒');
                resolve();
            };
            
            const onError = (e) => {
                clearTimeout(timeout);
                video.removeEventListener('loadeddata', onLoadedData);
                video.removeEventListener('error', onError);
                console.error('视频加载错误:', e);
                reject(new Error('视频格式不支持或文件损坏，请尝试MP4格式'));
            };
            
            video.addEventListener('loadeddata', onLoadedData);
            video.addEventListener('error', onError);
            
            // 尝试加载视频
            video.load();
        });

        const duration = video.duration;
        
        // 如果是安卓平台，先提取第一帧PNG（保持原始尺寸）
        if (platform === 'android') {
            updateProgress(15, '提取第一帧PNG...');
            
            // 跳转到第一帧
            video.currentTime = 0;
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('第一帧提取超时'));
                }, 5000);
                
                const onSeeked = () => {
                    clearTimeout(timeout);
                    resolve();
                };
                
                video.addEventListener('seeked', onSeeked, { once: true });
            });
            
            // 等待帧渲染
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // 创建canvas保存原始尺寸的第一帧
            const firstFrameCanvas = document.createElement('canvas');
            firstFrameCanvas.width = video.videoWidth;
            firstFrameCanvas.height = video.videoHeight;
            const firstFrameCtx = firstFrameCanvas.getContext('2d');
            
            if (firstFrameCtx) {
                firstFrameCtx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
                
                // 转换为Blob
                await new Promise((resolve) => {
                    firstFrameCanvas.toBlob((blob) => {
                        if (blob) {
                            currentFirstFrameBlob = blob;
                            console.log('第一帧PNG提取成功，尺寸:', video.videoWidth, 'x', video.videoHeight, '大小:', (blob.size / 1024).toFixed(2), 'KB');
                        }
                        resolve();
                    }, 'image/png');
                });
            }
        }
        
        if (!duration || duration <= 0 || !isFinite(duration)) {
            throw new Error('无法获取视频时长，请尝试其他视频文件');
        }

        // 限制最长视频为20秒
        const maxDuration = 20;
        const actualDuration = Math.min(duration, maxDuration);
        
        if (duration > maxDuration) {
            console.log(`视频时长${duration.toFixed(1)}秒，将只转换前${maxDuration}秒`);
        }
        
        const frameInterval = currentFps; // 每帧间隔（秒）
        let totalFrames = Math.floor(actualDuration / frameInterval);
        
        if (totalFrames < 2) {
            throw new Error(`视频时长太短（${duration.toFixed(2)}秒），至少需要${(currentFps * 2).toFixed(2)}秒`);
        }

        // 计算抽帧后的实际帧数
        const actualFrames = Math.ceil(totalFrames / currentFrameSkip);
        
        console.log(`视频时长: ${actualDuration.toFixed(1)}秒, 总帧数: ${totalFrames}, 抽帧间隔: ${currentFrameSkip}, 实际输出帧数: ${actualFrames}`);
        
        updateProgress(20, `准备提取 ${totalFrames} 帧（抽帧后 ${actualFrames} 帧）...`);

        // 创建canvas用于绘制帧
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (!ctx) {
            throw new Error('无法创建Canvas上下文，浏览器可能不支持');
        }

        // 提取帧为图片数组
        updateProgress(30, '开始提取帧...');
        const images = [];
        let frameCount = 0;
        let extractedCount = 0;
        
        for (let i = 0; i < totalFrames; i++) {
            // 根据抽帧间隔判断是否提取当前帧
            if (i % currentFrameSkip !== 0) {
                continue; // 跳过不需要的帧
            }
            
            // 确保最后一帧不会超出视频时长
            const targetTime = Math.min(i * frameInterval, actualDuration - 0.05);
            
            // 跳转到指定时间
            video.currentTime = targetTime;
            
            try {
                await new Promise((resolve, reject) => {
                    const timeout = setTimeout(() => {
                        reject(new Error(`帧${i + 1}提取超时`));
                    }, 5000);
                    
                    const onSeeked = () => {
                        clearTimeout(timeout);
                        resolve();
                    };
                    
                    const onError = () => {
                        clearTimeout(timeout);
                        reject(new Error('视频跳转失败'));
                    };
                    
                    video.addEventListener('seeked', onSeeked, { once: true });
                    video.addEventListener('error', onError, { once: true });
                });
                
                // 短暂延迟确保帧渲染
                await new Promise(resolve => setTimeout(resolve, 50));
                
                // 清空并绘制
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(video, 0, 0, width, height);
                
                // 将canvas转为图片URL
                const imageData = canvas.toDataURL('image/png');
                images.push(imageData);
                
                extractedCount++;
                const progress = 30 + Math.round((extractedCount / actualFrames) * 40);
                updateProgress(progress, `提取帧 ${extractedCount}/${actualFrames} (总进度 ${i + 1}/${totalFrames})...`);
                
            } catch (seekError) {
                console.warn(`跳过帧${i + 1}:`, seekError.message);
                // 继续处理下一帧
            }
            
            frameCount++;
        }

        if (frameCount < 2) {
            throw new Error(`提取的帧数太少（${frameCount}帧），无法生成GIF`);
        }

        console.log(`成功提取${frameCount}帧（从${totalFrames}帧中抽取）`);

        // 使用gifshot生成GIF
        updateProgress(70, '正在生成GIF...');
        
        // 计算实际的GIF帧间隔
        // 基础间隔 = 提取帧率 × 抽帧间隔
        // 实际间隔 = 基础间隔 / 播放速度倍率
        const baseInterval = currentFps * currentFrameSkip;
        const gifInterval = baseInterval / currentPlaybackSpeed;
        
        console.log(`GIF参数: 提取帧率=${currentFps}秒/帧, 抽帧间隔=${currentFrameSkip}, 播放速度=${currentPlaybackSpeed}x, 实际帧间隔=${gifInterval.toFixed(3)}秒`);
        
        gifshot.createGIF({
            images: images,
            gifWidth: width,
            gifHeight: height,
            interval: gifInterval, // 每帧间隔（秒）
            numFrames: frameCount,
            frameDuration: 1,
            sampleInterval: 10,
            numWorkers: 2
        }, function(obj) {
            if (!obj.error) {
                updateProgress(90, '转换GIF数据...');
                
                // 将base64转为Blob
                const base64Data = obj.image.split(',')[1];
                const binaryData = atob(base64Data);
                const arrayBuffer = new ArrayBuffer(binaryData.length);
                const uint8Array = new Uint8Array(arrayBuffer);
                
                for (let i = 0; i < binaryData.length; i++) {
                    uint8Array[i] = binaryData.charCodeAt(i);
                }
                
                const blob = new Blob([arrayBuffer], { type: 'image/gif' });
                currentGifBlob = blob;

                console.log('GIF生成完成，大小:', (blob.size / 1024).toFixed(2), 'KB');

                // 显示GIF预览
                const gifUrl = URL.createObjectURL(blob);
                gifPreview.src = gifUrl;
                
                // 更新GIF信息
                gifSize.textContent = `${width}×${height}`;
                gifFileSize.textContent = `${(blob.size / 1024 / 1024).toFixed(2)} MB`;
                // 显示实际播放速率
                const baseInterval = currentFps * currentFrameSkip;
                const actualInterval = baseInterval / currentPlaybackSpeed;
                currentFpsDisplay.textContent = `${currentFps}秒/帧`;
                currentFrameSkipDisplay.textContent = `${currentFrameSkip}`;
                currentPlaybackSpeedDisplay.textContent = `${currentPlaybackSpeed}x (实际: ${actualInterval.toFixed(3)}秒/帧)`;

                // 显示GIF预览区域
                gifPreviewSection.classList.remove('hidden');
                gifPreviewSection.classList.add('fade-in');
                
                updateProgress(100, '转换完成！');
                
                // 2秒后隐藏进度条
                setTimeout(() => {
                    progressSection.classList.add('hidden');
                }, 2000);

                hideError();
                
                // 启用按钮
                androidBtn.disabled = false;
                iosBtn.disabled = false;
                applyFpsBtn.disabled = false;
                
                // 清理
                cleanupVideo();
            } else {
                throw new Error('GIF生成失败: ' + obj.error);
            }
        });

    } catch (error) {
        console.error('转换失败:', error);
        console.error('错误堆栈:', error.stack);
        const errorMsg = error.message || error.toString() || '未知错误';
        showError('视频转换失败: ' + errorMsg);
        progressSection.classList.add('hidden');
        
        // 启用按钮
        androidBtn.disabled = false;
        iosBtn.disabled = false;
        applyFpsBtn.disabled = false;
        
        // 清理
        cleanupVideo();
    }
    
    // 清理函数
    function cleanupVideo() {
        try {
            if (video && video.parentNode) {
                video.pause();
                video.src = '';
                document.body.removeChild(video);
            }
            if (videoUrl) {
                URL.revokeObjectURL(videoUrl);
            }
        } catch (e) {
            console.warn('清理视频资源时出错:', e);
        }
    }
}

// 下载GIF
function downloadGif() {
    if (!currentGifBlob) {
        showError('没有可下载的GIF文件');
        return;
    }

    let gifFileName;
    if (currentPlatform === 'android') {
        gifFileName = '安卓动图9.gif';
        
        // 如果有第一帧PNG，先下载PNG
        if (currentFirstFrameBlob) {
            const pngUrl = URL.createObjectURL(currentFirstFrameBlob);
            const pngLink = document.createElement('a');
            pngLink.href = pngUrl;
            pngLink.download = '安卓视频首帧.png';
            document.body.appendChild(pngLink);
            pngLink.click();
            document.body.removeChild(pngLink);
            URL.revokeObjectURL(pngUrl);
            
            console.log('已下载第一帧PNG');
            
            // 延迟下载GIF，避免浏览器阻止多个下载
            setTimeout(() => {
                downloadGifFile(gifFileName);
            }, 500);
        } else {
            downloadGifFile(gifFileName);
        }
    } else {
        // iOS根据原文件名判断
        if (currentVideoFileName.includes('9')) {
            gifFileName = 'iOS动图9.gif';
        } else if (currentVideoFileName.includes('26')) {
            gifFileName = 'iOS动图26.gif';
        } else {
            gifFileName = 'iOS动图9.gif'; // 默认
        }
        downloadGifFile(gifFileName);
    }
}

// 下载GIF文件的辅助函数
function downloadGifFile(fileName) {
    const url = URL.createObjectURL(currentGifBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    console.log('已下载GIF文件:', fileName);
}

// 更新进度
function updateProgress(percent, text) {
    progressBar.style.width = `${percent}%`;
    progressText.textContent = text;
}

// 显示错误
function showError(message) {
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
    errorMessage.classList.add('fade-in');
    
    // 5秒后自动隐藏
    setTimeout(() => {
        hideError();
    }, 5000);
}

// 隐藏错误
function hideError() {
    errorMessage.classList.add('hidden');
}

// 刷新视频模式识别
function refreshVideoMode() {
    if (!currentVideoFile) {
        return;
    }
    
    console.log('刷新视频模式识别，当前模式:', currentMode, '文件名:', currentVideoFileName);
    
    // 重新判断是否为套装视频
    isSuitVideo = currentVideoFileName.includes('9');
    
    // 根据模式和文件名显示/隐藏套装视频按钮
    if (currentMode === 'suit' && isSuitVideo) {
        suitVideoButtons.classList.remove('hidden');
        suitVideoButtons.classList.add('fade-in');
        console.log('显示套装视频转化按钮（文件名包含"9"）');
    } else {
        suitVideoButtons.classList.add('hidden');
        suitProgressSection.classList.add('hidden');
        console.log('隐藏套装视频转化按钮');
    }
    
    // 主题模式下始终显示平台选择按钮
    if (currentMode === 'theme') {
        platformButtons.classList.remove('hidden');
    }
}

// 转换套装视频
async function convertSuitVideo() {
    if (!currentVideoFile) {
        showError('请先上传视频文件');
        return;
    }

    if (!isSuitVideo) {
        showError('当前视频文件名不包含"9"，无法进行套装视频转化');
        return;
    }

    try {
        // 显示套装视频进度
        suitProgressSection.classList.remove('hidden');
        updateSuitProgress(0, '准备转换套装视频...');

        // 禁用按钮
        convertSuitVideoBtn.disabled = true;

        // 创建视频元素
        updateSuitProgress(10, '加载视频...');
        const video = document.createElement('video');
        video.muted = true;
        video.playsInline = true;
        video.preload = 'auto';
        
        const videoUrl = URL.createObjectURL(currentVideoFile);
        video.src = videoUrl;

        // 等待视频加载
        await new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error('视频加载超时'));
            }, 30000);

            video.onloadedmetadata = () => {
                clearTimeout(timeout);
                resolve();
            };

            video.onerror = () => {
                clearTimeout(timeout);
                reject(new Error('视频加载失败'));
            };
        });

        updateSuitProgress(30, '创建画布...');

        // 创建canvas用于绘制调整尺寸后的视频
        const canvas = document.createElement('canvas');
        canvas.width = 656;
        canvas.height = 494;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            throw new Error('无法创建Canvas上下文');
        }

        // 使用MediaRecorder录制视频
        updateSuitProgress(50, '开始录制视频...');
        
        // 获取canvas的视频流
        const canvasStream = canvas.captureStream(30); // 30fps
        
        // 创建一个独立的video元素来获取音频流
        let combinedStream = canvasStream;
        let audioVideo = null;
        
        try {
            // 创建独立的video元素用于音频
            audioVideo = document.createElement('video');
            audioVideo.muted = false; // 不静音
            audioVideo.src = videoUrl;
            audioVideo.load();
            
            // 等待音频video加载
            await new Promise((resolve) => {
                audioVideo.onloadedmetadata = () => resolve();
            });
            
            // 使用captureStream获取包含音频的流
            const audioStream = audioVideo.captureStream();
            const audioTracks = audioStream.getAudioTracks();
            
            if (audioTracks.length > 0) {
                // 合并视频流和音频流
                combinedStream = new MediaStream([
                    ...canvasStream.getVideoTracks(),
                    ...audioTracks
                ]);
                console.log('已添加音频轨道，音频轨道数:', audioTracks.length);
            } else {
                console.warn('原视频没有音频轨道');
            }
        } catch (audioError) {
            console.warn('无法捕获音频:', audioError);
            // 如果音频捕获失败，继续使用只有视频的流
        }
        
        // 尝试使用MP4格式，如果不支持则降级到WebM
        let mimeType = 'video/mp4';
        let fileExtension = 'mp4';
        
        if (!MediaRecorder.isTypeSupported('video/mp4')) {
            console.warn('浏览器不支持MP4格式，使用WebM格式');
            mimeType = 'video/webm;codecs=vp9';
            fileExtension = 'webm';
        }
        
        const mediaRecorder = new MediaRecorder(combinedStream, {
            mimeType: mimeType,
            videoBitsPerSecond: 2500000
        });

        const chunks = [];
        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) {
                chunks.push(e.data);
            }
        };

        // 开始录制
        mediaRecorder.start();
        
        // 同时播放两个video以保持音视频同步
        video.play();
        if (audioVideo) {
            audioVideo.play();
        }

        // 绘制视频帧到canvas
        const drawFrame = () => {
            if (!video.paused && !video.ended) {
                ctx.drawImage(video, 0, 0, 656, 494);
                requestAnimationFrame(drawFrame);
            }
        };
        drawFrame();

        // 等待视频播放完成
        await new Promise((resolve) => {
            video.onended = () => {
                mediaRecorder.stop();
                if (audioVideo) {
                    audioVideo.pause();
                }
                resolve();
            };
        });

        // 等待录制完成
        await new Promise((resolve) => {
            mediaRecorder.onstop = () => {
                resolve();
            };
        });

        updateSuitProgress(80, '处理视频数据...');

        // 创建Blob，使用实际的mimeType
        const videoBlob = new Blob(chunks, { type: mimeType });
        
        // 存储视频Blob和文件扩展名
        currentSuitVideoBlob = videoBlob;
        currentSuitVideoBlob.fileExtension = fileExtension;

        updateSuitProgress(90, '生成预览...');

        // 显示预览
        const previewUrl = URL.createObjectURL(videoBlob);
        suitVideoPreview.src = previewUrl;

        // 更新信息
        suitVideoSize.textContent = '656×494';
        suitVideoFileSize.textContent = `${(videoBlob.size / 1024 / 1024).toFixed(2)} MB`;

        // 显示预览区域
        suitVideoPreviewSection.classList.remove('hidden');
        suitVideoPreviewSection.classList.add('fade-in');

        updateSuitProgress(100, '转换完成！');

        // 2秒后隐藏进度条
        setTimeout(() => {
            suitProgressSection.classList.add('hidden');
        }, 2000);

        // 启用按钮
        convertSuitVideoBtn.disabled = false;

        // 清理
        URL.revokeObjectURL(videoUrl);
        if (audioVideo) {
            audioVideo.src = '';
            audioVideo = null;
        }
        hideError();

        console.log('套装视频转换完成，尺寸: 656×494');

    } catch (error) {
        console.error('套装视频转换失败:', error);
        showError('套装视频转换失败: ' + error.message);
        suitProgressSection.classList.add('hidden');
        convertSuitVideoBtn.disabled = false;
    }
}

// 下载套装视频
function downloadSuitVideo() {
    if (!currentSuitVideoBlob) {
        showError('没有可下载的套装视频');
        return;
    }

    // 生成文件名：原文件名去掉扩展名 + "tz" + 文件扩展名
    const nameWithoutExt = currentVideoFileName.replace(/\.[^/.]+$/, '');
    const fileExtension = currentSuitVideoBlob.fileExtension || 'mp4';
    const fileName = `${nameWithoutExt}tz.${fileExtension}`;

    const url = URL.createObjectURL(currentSuitVideoBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    console.log('已下载套装视频:', fileName);
}

// 更新套装视频进度
function updateSuitProgress(percent, text) {
    suitProgressBar.style.width = `${percent}%`;
    suitProgressText.textContent = text;
}