/* ================================================================
   张子轩 20岁农历生日快乐 · 交互与彩蛋逻辑
   ================================================================ */

// 💡【快捷配置区】口令 & 温柔背景音乐音量
const CONFIG = {
  PUBLIC_PASSCODE: 'happyzzxbirthday',
  SECRET_PASSCODE: 'zzxzscforever',
  GIRLFRIEND_NAME: '张子轩',
  BIRTH_YEAR: 2006,
  BGM_FILENAME: 'bgm.mp3', // 旅行团《永远都会在》
  DEFAULT_BGM_VOLUME: 0.16, // 轻柔背景音量（0 ~ 1）
  STORAGE_PREFIX: 'zixuan_20th_bday_'
};

// ==================== 15 张珍藏照片数据 ====================
const PHOTOS = [
  {
    id: 'wuhan-birthday',
    src: '上周末刚刚在武汉过的生日.jpg',
    title: '12.12 在武汉和朋友们提前过 20 岁生日！🍒🎂',
    caption: '朋友们从各地赶过来一起提前过生日，热气腾腾的火锅配超美味的樱桃巧克力蛋糕，捧着蛋糕笑眯眯的小寿星真的太可爱啦！今天农历正日子，再说一遍：20岁生日快乐！',
    location: '武汉',
    city: '武汉',
    category: '武汉',
    date: '2026.12.12 · 武汉',
    tags: ['#武汉提前过生日', '#樱桃巧克力蛋糕', '#20岁小寿星'],
    baseLikes: 520,
    defaultComments: [
      { text: '那天的樱桃蛋糕和火锅都超级赞，但最甜的是你 🍒', time: '男朋友置顶' }
    ]
  },
  {
    id: 'couple-selfie',
    src: '微信图片_20261216231039_29_401.jpg',
    title: '白T恤情侣装自拍 · 甜甜的我们 🤍',
    caption: '最喜欢这张合照啦！两只戴眼镜的小可爱靠在一起，嘴角都藏不住笑意。希望以后每一年生日，都能这样紧紧贴在一起拍好多好多合照。',
    location: '我们的日常',
    city: '日常',
    category: '日常',
    date: '专属心动定格',
    tags: ['#情侣合照', '#甜甜日常', '#永远偏爱'],
    baseLikes: 999,
    defaultComments: [
      { text: '白T恤情侣装满分！张子轩怎么拍都好看 💗', time: '专属摄影师' }
    ]
  },
  {
    id: 'pku-1',
    src: '北京大学.jpg',
    title: '一起漫步北京大学 · 青春限定的浪漫 🎓✨',
    caption: '把夏末秋初的风和燕园的阳光一起收进相机里，走在校园里的时候觉得空气都是甜甜的。',
    location: '北京大学',
    city: '北京',
    category: '北大',
    date: '北京之旅 · 燕园',
    tags: ['#北京大学', '#燕园漫步', '#一起看风景'],
    baseLikes: 328,
    defaultComments: []
  },
  {
    id: 'usj-main',
    src: '北京环球影城.jpg',
    title: '北京环球影城打卡！快乐能量满格 🎢🌟',
    caption: '在环球影城做一天无忧无虑的小朋友！尖叫、大笑、疯狂拍照，和你一起玩什么项目都超级加倍开心。',
    location: '北京环球影城',
    city: '北京',
    category: '环球',
    date: '北京之旅 · 环球影城',
    tags: ['#北京环球影城', '#快乐星球', '#游乐园约会'],
    baseLikes: 412,
    defaultComments: []
  },
  {
    id: 'wuhan-sushiro',
    src: '武汉寿司郎.jpg',
    title: '武汉寿司郎干饭实录 🍣🥢',
    caption: '和子轩一起吃寿司郎也太幸福了吧！一盘接一盘根本停不下来，20岁也要继续做快乐干饭小能手，而且怎么吃都不胖！',
    location: '武汉 · 寿司郎',
    city: '武汉',
    category: '武汉',
    date: '武汉美食打卡',
    tags: ['#武汉寿司郎', '#快乐干饭人', '#吃货日常'],
    baseLikes: 286,
    defaultComments: []
  },
  {
    id: 'hk-trip',
    src: '香港.jpg',
    title: '香港漫游记 · 浪漫街头的电影感 🌆💗',
    caption: '香港的街头、海风和霓虹都很有电影感，但镜头里最抢镜的永远是你呀。',
    location: '香港',
    city: '香港',
    category: '深港',
    date: '香港之旅',
    tags: ['#香港旅行', '#浪漫漫步', '#专属记忆'],
    baseLikes: 365,
    defaultComments: []
  },
  {
    id: 'pku-shaoyuan',
    src: '北京大学勺园中餐厅.jpg',
    title: '北京大学勺园中餐厅 · 美味干饭时光 🥢✨',
    caption: '逛完校园来勺园中餐厅美美吃一顿！只要和你面对面坐着吃饭，每一顿都是米其林五星级体验。',
    location: '北大 · 勺园中餐厅',
    city: '北京',
    category: '北大',
    date: '北京之旅 · 勺园',
    tags: ['#勺园中餐厅', '#北大美食', '#约会日记'],
    baseLikes: 248,
    defaultComments: []
  },
  {
    id: 'shenzhen-gift',
    src: '深圳行给我堂妹送礼物.jpg',
    title: '深圳行 · 细心给堂妹挑礼物的小天使 🎁🌷',
    caption: '在深圳的时候你认真帮我堂妹挑礼物的样子真的好温柔、好细心！世界上怎么会有张子轩这么善解人意的女孩子呀。',
    location: '深圳',
    city: '深圳',
    category: '深港',
    date: '深圳之旅',
    tags: ['#深圳行', '#温柔小天使', '#暖心瞬间'],
    baseLikes: 390,
    defaultComments: [
      { text: '细心又温柔的宝藏女孩，超级感动 🤍', time: '男朋友' }
    ]
  },
  {
    id: 'universal-1',
    src: '环球影城.jpg',
    title: '环球影城快乐胶片 · 第一弹 🎬🎡',
    caption: '每一步都是彩色的童话世界，记录下你眼睛亮晶晶的瞬间！',
    location: '北京环球影城',
    city: '北京',
    category: '环球',
    date: '北京之旅 · 环球影城',
    tags: ['#环球影城', '#出片圣地', '#可爱满分'],
    baseLikes: 311,
    defaultComments: []
  },
  {
    id: 'wuhan-park',
    src: '武汉中山公园.jpg',
    title: '武汉中山公园散步 · 温柔的慢时光 🌿☀️',
    caption: '在武汉中山公园慢悠悠地散步聊天，阳光洒在树叶上，日子安安静静却闪闪发光。',
    location: '武汉 · 中山公园',
    city: '武汉',
    category: '武汉',
    date: '武汉漫步',
    tags: ['#武汉中山公园', '#公园散步', '#治愈系'],
    baseLikes: 274,
    defaultComments: []
  },
  {
    id: 'pku-boxindi',
    src: '北京大学泊星地.jpg',
    title: '北京大学泊星地 · 宝藏小角落 ☕📚',
    caption: '在泊星地度过的惬意午后，连时间都好像慢了半拍，超级有氛围感！',
    location: '北大 · 泊星地',
    city: '北京',
    category: '北大',
    date: '北京之旅 · 泊星地',
    tags: ['#泊星地', '#文艺打卡', '#冬日暖意'],
    baseLikes: 256,
    defaultComments: []
  },
  {
    id: 'universal-2',
    src: '环球影城 (2).jpg',
    title: '环球影城快乐胶片 · 第二弹 ✨🧸',
    caption: '走了一万步也不觉得累，因为牵着你的手到处逛街拍照本身就是最棒的充电方式！',
    location: '北京环球影城',
    city: '北京',
    category: '环球',
    date: '北京之旅 · 环球影城',
    tags: ['#环球影城二刷预定', '#手账素材', '#心动'],
    baseLikes: 298,
    defaultComments: []
  },
  {
    id: 'pku-2',
    src: '北京大学 (2).jpg',
    title: '燕园随拍 · 镜头里最可爱的风景 📷🍂',
    caption: '别人拍风景，我拍风景里的张子轩。不管背景多好看，焦点永远锁定你！',
    location: '北京大学',
    city: '北京',
    category: '北大',
    date: '北京之旅 · 燕园',
    tags: ['#北京大学', '#男友视角', '#满分可爱'],
    baseLikes: 342,
    defaultComments: []
  },
  {
    id: 'universal-3',
    src: '环球影城 (3).jpg',
    title: '环球影城快乐胶片 · 第三弹 🍿🎀',
    caption: '把这一天的快乐打包存档，以后每次不开心的时候翻出来看一看，就会立刻嘴角上扬！',
    location: '北京环球影城',
    city: '北京',
    category: '环球',
    date: '北京之旅 · 环球影城',
    tags: ['#快乐存档', '#环球影城', '#甜度超标'],
    baseLikes: 305,
    defaultComments: []
  },
  {
    id: 'pku-3',
    src: '北京大学 (3).jpg',
    title: '燕园纪念 · 青春里闪闪发光的一页 🎓💛',
    caption: '把一起走过的路都变成相册里的星星，20岁我们继续解锁更多新地图呀！',
    location: '北京大学',
    city: '北京',
    category: '北大',
    date: '北京之旅 · 燕园',
    tags: ['#北京大学', '#美好回忆', '#20岁继续出发'],
    baseLikes: 319,
    defaultComments: []
  }
];

// ==================== 夸夸扭蛋文案池 ====================
const GACHA_MESSAGES = [
  { emoji: '🌸', tag: '小樱的魔法咒语', text: '木之本樱说「绝对没问题的」！20 岁的张子轩，不管遇到什么事都会顺顺利利、闪闪发光！' },
  { emoji: '🐾', tag: '罗小黑的蹭蹭', text: '罗小黑带着比丢来给小寿星送祝福啦：愿你永远自由可爱，一直被世界温柔以待 🐈‍⬛💚' },
  { emoji: '🍒', tag: '甜度超标奖', text: '张子轩笑起来眼睛弯弯的样子，比武汉的樱桃巧克力蛋糕还要甜 100 倍！' },
  { emoji: '🎀', tag: '20岁特权卡', text: '正式进入 20 岁啦！从今天起，你拥有无限次被男朋友偏爱和哄开心的永久特权 👑' },
  { emoji: '✈️', tag: '最佳旅伴奖', text: '和你一起去北大、去环球影城、去武汉、去深圳和香港，世界因为有你变得超级好玩！' },
  { emoji: '🌷', tag: '温柔小天使', text: '记得深圳行你细心给堂妹挑礼物的样子，你真的是全宇宙最温柔善良的女孩子 🤍' },
  { emoji: '🍣', tag: '干饭福气卡', text: '祝 20 岁的子轩吃遍寿司郎、火锅和所有小甜品，永远开心，永远怎么吃都不胖！' },
  { emoji: '⭐', tag: '库洛牌·希望', text: '2006 年冬月初八那天，一定有一颗最可爱的小星星悄悄降落到地球上，名字叫张子轩 ✨' },
  { emoji: '📸', tag: '小红书高颜值', text: '不管怎么抓拍都超级上镜！我手机相册里内存占最多的就是你的可爱瞬间 📱💗' },
  { emoji: '🎵', tag: '永远都会在', text: '就像旅行团唱的那样：无论未来的路有多远，我永远都会在你身边陪你走下去 🤍' }
];

// ==================== 宠爱兑换券数据 ====================
const COUPONS = [
  {
    id: 'coupon-food',
    emoji: '🍣',
    title: '寿司郎 / 火锅无限畅吃券',
    desc: '想吃什么随时点单，男朋友全额买单绝不眨眼！'
  },
  {
    id: 'coupon-milktea',
    emoji: '🧋',
    title: '随时随地奶茶小甜水续命券',
    desc: '三分糖去冰加小料，专治一切学习疲惫与小情绪 ✨'
  },
  {
    id: 'coupon-trip',
    emoji: '✈️',
    title: '下一站浪漫双人旅行券',
    desc: '继北京、武汉、深圳、香港之后，下一个目的地由寿星指定！'
  },
  {
    id: 'coupon-hug',
    emoji: '🫂',
    title: '无条件贴贴哄开心终生券',
    desc: '不讲道理只讲偏爱，24小时在线响应，永久有效 💖'
  }
];

// ==================== Web Audio 八音盒与音效 ====================
class CuteAudioEngine {
  constructor() {
    this.ctx = null;
    this.isPlayingMusic = false;
    this.musicTimer = null;
    this.noteIndex = 0;
    this.customAudioLoaded = false;
    this.audioEl = null;
    // Happy Birthday 简谱旋律 (频率Hz, 拍数)
    this.melody = [
      [392.0, 0.75], [392.0, 0.25], [440.0, 1], [392.0, 1], [523.25, 1], [493.88, 2],
      [392.0, 0.75], [392.0, 0.25], [440.0, 1], [392.0, 1], [587.33, 1], [523.25, 2],
      [392.0, 0.75], [392.0, 0.25], [783.99, 1], [659.25, 1], [523.25, 1], [493.88, 1], [440.0, 1.5],
      [698.46, 0.75], [698.46, 0.25], [659.25, 1], [523.25, 1], [587.33, 1], [523.25, 2.4]
    ];
  }

  initAudioElement() {
    this.audioEl = document.getElementById('bgmAudio');
    if (!this.audioEl) return;
    this.audioEl.volume = CONFIG.DEFAULT_BGM_VOLUME;
    this.audioEl.src = CONFIG.BGM_FILENAME;
    this.audioEl.addEventListener('canplaythrough', () => {
      this.customAudioLoaded = true;
      this.updateMusicUI();
    });
    this.audioEl.addEventListener('error', () => {
      this.customAudioLoaded = false;
    });
  }

  setVolume(vol) {
    const clamped = Math.max(0, Math.min(0.6, Number(vol) || 0));
    if (this.audioEl) this.audioEl.volume = clamped;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, duration = 0.25, volume = 0.05, type = 'sine') {
    this.ensureContext();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // 整体柔和轻音量
    const softVol = Math.min(volume, 0.06);
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.exponentialRampToValueAtTime(softVol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playKeyNote(digit) {
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const freq = scale[Number(digit) % scale.length] || 659.25;
    this.playTone(freq, 0.18, 0.035, 'triangle');
  }

  playError() {
    this.playTone(260, 0.14, 0.04, 'sine');
    setTimeout(() => this.playTone(220, 0.18, 0.04, 'sine'), 100);
  }

  playSuccessFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      setTimeout(() => this.playTone(f, 0.36, 0.048, 'triangle'), idx * 95);
    });
  }

  startMusicBox() {
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    if (this.audioEl) {
      this.audioEl.volume = Math.min(this.audioEl.volume || CONFIG.DEFAULT_BGM_VOLUME, 0.5);
      this.audioEl.play().then(() => {
        this.customAudioLoaded = true;
        this.updateMusicUI();
      }).catch(() => {
        // 如果音频加载失败则回退到内置八音盒
        this.customAudioLoaded = false;
        this.ensureContext();
        this.playNextMelodyNote();
        this.updateMusicUI();
      });
    } else {
      this.ensureContext();
      this.playNextMelodyNote();
      this.updateMusicUI();
    }
  }

  stopMusicBox() {
    this.isPlayingMusic = false;
    if (this.musicTimer) clearTimeout(this.musicTimer);
    if (this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.updateMusicUI();
  }

  toggleMusicBox() {
    if (this.isPlayingMusic) this.stopMusicBox();
    else this.startMusicBox();
  }

  playNextMelodyNote() {
    if (!this.isPlayingMusic || this.customAudioLoaded) return;
    const [freq, beats] = this.melody[this.noteIndex];
    const beatMs = 430;
    this.playTone(freq, (beats * beatMs) / 1000 + 0.22, 0.035, 'sine');
    this.playTone(freq * 2, 0.25, 0.012, 'triangle');
    this.noteIndex = (this.noteIndex + 1) % this.melody.length;
    this.musicTimer = setTimeout(() => this.playNextMelodyNote(), beats * beatMs);
  }

  updateMusicUI() {
    const btn = document.getElementById('musicToggleBtn');
    const label = document.getElementById('musicLabel');
    if (!btn || !label) return;
    btn.classList.toggle('playing', this.isPlayingMusic);
    if (this.isPlayingMusic) {
      label.textContent = this.customAudioLoaded ? '永远都会在 ♫' : '八音盒 ♫';
    } else {
      label.textContent = this.customAudioLoaded ? '永远都会在' : '生日八音盒';
    }
  }
}

const audioEngine = new CuteAudioEngine();

// ==================== 彩纸与爱心特效画布 ====================
class ConfettiManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.running = false;
    this.colors = ['#ff7ba9', '#ffd166', '#9be2c3', '#c8b6ff', '#ffad85', '#ff99c8', '#fff0b3'];
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  burst(count = 85, originX = window.innerWidth / 2, originY = window.innerHeight * 0.35) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 9.5;
      this.particles.push({
        x: originX + (Math.random() - 0.5) * 80,
        y: originY + (Math.random() - 0.5) * 40,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        size: 6 + Math.random() * 7,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        rot: Math.random() * 360,
        vrot: (Math.random() - 0.5) * 12,
        shape: Math.random() > 0.45 ? 'rect' : 'circle',
        alpha: 1,
        gravity: 0.22 + Math.random() * 0.1
      });
    }
    if (!this.running) {
      this.running = true;
      this.loop();
    }
  }

  loop() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.particles = this.particles.filter((p) => p.alpha > 0.02 && p.y < canvas.height + 40);

    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.99;
      p.rot += p.vrot;
      p.alpha -= 0.008;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      if (p.shape === 'rect') {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (this.particles.length > 0) {
      requestAnimationFrame(() => this.loop());
    } else {
      this.running = false;
    }
  }
}

const confetti = new ConfettiManager(document.getElementById('confettiCanvas'));

// ==================== 本地存储工具 ====================
function loadStore(key, fallback) {
  try {
    const raw = localStorage.getItem(CONFIG.STORAGE_PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStore(key, value) {
  try {
    localStorage.setItem(CONFIG.STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // 忽略隐私模式存储限制
  }
}

// ==================== 1. 双口令密码锁逻辑（输错自动施法填入） ====================
function initLockScreen() {
  const lockScreen = document.getElementById('lockScreen');
  const mainApp = document.getElementById('mainApp');
  const lockCard = lockScreen.querySelector('.lock-card');
  const form = document.getElementById('passcodeForm');
  const input = document.getElementById('passcodeInput');
  const togglePwdBtn = document.getElementById('togglePwdBtn');
  const statusEl = document.getElementById('lockStatus');
  const hintBox = document.getElementById('lockHintBox');
  const secretSection = document.getElementById('secret-section');
  const secretNavPill = document.getElementById('secretNavPill');
  const secretMobileNav = document.getElementById('secretMobileNav');
  let autofilling = false;

  function applySecretMode(isSecret) {
    secretSection.classList.toggle('hidden', !isSecret);
    secretNavPill.classList.toggle('hidden', !isSecret);
    if (secretMobileNav) secretMobileNav.classList.toggle('hidden', !isSecret);
  }

  function unlockSuccess(isSecret) {
    applySecretMode(isSecret);
    statusEl.textContent = '🌸 封印解除！欢迎进入张子轩的 20 岁甜心手账 ✨';
    audioEngine.playSuccessFanfare();
    audioEngine.startMusicBox();
    confetti.burst(isSecret ? 130 : 95);
    setTimeout(() => {
      lockScreen.classList.add('unlocking');
      mainApp.classList.remove('hidden');
      setTimeout(() => {
        lockScreen.classList.add('hidden');
        lockScreen.classList.remove('unlocking');
      }, 620);
    }, 400);
  }

  function magicAutofillPublicPasscode() {
    if (autofilling) return;
    autofilling = true;
    input.type = 'text';
    togglePwdBtn.textContent = '🙈';
    input.value = '';
    statusEl.textContent = '🌸 没猜中也没关系~ 小樱和小黑正在施法自动填入祝福口令...';

    const target = CONFIG.PUBLIC_PASSCODE;
    let i = 0;
    const timer = setInterval(() => {
      input.value += target[i];
      audioEngine.playKeyNote(i);
      i++;
      if (i >= target.length) {
        clearInterval(timer);
        autofilling = false;
        statusEl.textContent = '✨ 魔法填入完成！点击「🌸 封印解除」进入手账吧 🐾';
      }
    }, 55);
  }

  togglePwdBtn.addEventListener('click', () => {
    const isPwd = input.type === 'password';
    input.type = isPwd ? 'text' : 'password';
    togglePwdBtn.textContent = isPwd ? '🙈' : '👁️';
    input.focus();
  });

  input.addEventListener('input', () => {
    if (autofilling) return;
    if (input.value.length > 0) {
      audioEngine.playKeyNote(input.value.length);
      statusEl.textContent = '✨ 按回车或点击「🌸 封印解除」开启 ✨';
    } else {
      statusEl.textContent = '✨ 输入口令开启 20 岁手账 ✨';
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (autofilling) return;
    const val = input.value.trim().toLowerCase();

    if (val === CONFIG.SECRET_PASSCODE.toLowerCase()) {
      unlockSuccess(true);
    } else if (val === CONFIG.PUBLIC_PASSCODE.toLowerCase()) {
      unlockSuccess(false);
    } else {
      // 输错一次后，不透露任何其他密码，直接施展魔法自动填入公开祝福口令
      lockCard.classList.remove('shake');
      void lockCard.offsetWidth;
      lockCard.classList.add('shake');
      magicAutofillPublicPasscode();
    }
  });

  document.getElementById('hintBtn').addEventListener('click', () => {
    audioEngine.playTone(880, 0.16, 0.04, 'triangle');
    hintBox.classList.add('highlight');
    hintBox.textContent = '🌸 随便输入几个字点一下「封印解除」，小樱和小黑就会施展魔法帮你填好祝福口令哦 🐾';
    setTimeout(() => hintBox.classList.remove('highlight'), 1500);
  });

  // 重新锁上手账按钮
  document.getElementById('relockBtn').addEventListener('click', () => {
    input.value = '';
    input.type = 'password';
    togglePwdBtn.textContent = '👁️';
    applySecretMode(false);
    statusEl.textContent = '✨ 输入口令开启 20 岁手账 ✨';
    audioEngine.stopMusicBox();
    mainApp.classList.add('hidden');
    lockScreen.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'instant' });
    setTimeout(() => input.focus(), 100);
  });
}

// ==================== 1.5 双生日限定展期 (12.16 -> 12.27) ====================
function initExhibitionProgress() {
  const fillEl = document.getElementById('exhibitionFill');
  const textEl = document.getElementById('solarCountdownText');
  if (!fillEl || !textEl) return;

  const start = new Date('2026-12-16T00:00:00+08:00');
  const end = new Date('2026-12-27T23:59:59+08:00');
  const solarDay = new Date('2026-12-27T00:00:00+08:00');
  const now = new Date();

  const totalMs = end - start;
  const elapsedMs = Math.max(0, Math.min(totalMs, now - start));
  const pct = Math.max(10, Math.min(100, Math.round((elapsedMs / totalMs) * 100)));
  fillEl.style.width = `${pct}%`;

  const diffDays = Math.ceil((solarDay - now) / (1000 * 60 * 60 * 24));
  if (diffDays > 0) {
    textEl.textContent = `距离 12.27 公历生日还有 ${diffDays} 天 · 持续营业中 ✨`;
  } else if (diffDays === 0) {
    textEl.textContent = '🎉 今天就是 12.27 公历生日正日子啦！双生日快乐！';
  } else {
    textEl.textContent = '💗 12.16 — 12.27 20岁双生日纪念已永久珍藏 ✨';
  }
}

// ==================== 2. 小红书瀑布流相册 & 弹窗 ====================
let likedMap = loadStore('likes', {});
let commentsMap = loadStore('comments', {});
let activeFilter = 'all';
let currentModalPhotoId = null;

function getLikeCount(photo) {
  return photo.baseLikes + (likedMap[photo.id] ? 1 : 0);
}

function renderGallery(filter = 'all') {
  activeFilter = filter;
  const container = document.getElementById('xhsMasonry');
  const filtered = filter === 'all' ? PHOTOS : PHOTOS.filter((p) => p.category === filter || p.city === filter);

  container.innerHTML = filtered
    .map((photo) => {
      const isLiked = !!likedMap[photo.id];
      const likes = getLikeCount(photo);
      return `
        <article class="xhs-card" data-photo-id="${photo.id}">
          <div class="xhs-thumb-wrap">
            <img src="${photo.src}" alt="${photo.title}" loading="lazy" />
            <span class="xhs-loc-badge">📍 ${photo.location}</span>
          </div>
          <div class="xhs-card-body">
            <h3 class="xhs-card-title">${photo.title}</h3>
            <div class="xhs-card-meta">
              <span class="xhs-mini-author">🐶 专属记忆</span>
              <button type="button" class="xhs-like-btn ${isLiked ? 'liked' : ''}" data-like-id="${photo.id}">
                <span class="heart">${isLiked ? '❤️' : '🤍'}</span>
                <span class="count">${likes}</span>
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function togglePhotoLike(photoId) {
  likedMap[photoId] = !likedMap[photoId];
  saveStore('likes', likedMap);
  if (likedMap[photoId]) {
    audioEngine.playTone(880, 0.16, 0.09, 'triangle');
  }
  renderGallery(activeFilter);
  if (currentModalPhotoId === photoId) {
    updateModalLikeUI(photoId);
  }
}

function updateModalLikeUI(photoId) {
  const photo = PHOTOS.find((p) => p.id === photoId);
  if (!photo) return;
  const btn = document.getElementById('modalLikeBtn');
  const countEl = document.getElementById('modalLikeCount');
  const isLiked = !!likedMap[photoId];
  btn.querySelector('.heart-icon').textContent = isLiked ? '❤️' : '🤍';
  countEl.textContent = getLikeCount(photo);
}

function renderModalComments(photo) {
  const listEl = document.getElementById('modalCommentsList');
  const userComments = commentsMap[photo.id] || [];
  const allComments = [...photo.defaultComments, ...userComments];

  if (allComments.length === 0) {
    listEl.innerHTML = `<div class="comment-item">还没有留言贴纸哦，快来写下第一条悄悄话吧 ✨</div>`;
    return;
  }

  listEl.innerHTML = allComments
    .map(
      (c) => `
      <div class="comment-item">
        <div>${escapeHtml(c.text)}</div>
        <small>🎀 ${escapeHtml(c.time)}</small>
      </div>
    `
    )
    .join('');
}

function openPhotoModal(photoId) {
  const photo = PHOTOS.find((p) => p.id === photoId);
  if (!photo) return;
  currentModalPhotoId = photoId;

  document.getElementById('modalImg').src = photo.src;
  document.getElementById('modalImg').alt = photo.title;
  document.getElementById('modalLocation').textContent = `📍 ${photo.location}`;
  document.getElementById('modalTitle').textContent = photo.title;
  document.getElementById('modalCaption').textContent = photo.caption;
  document.getElementById('modalDate').textContent = `🗓️ ${photo.date}`;
  document.getElementById('modalTags').innerHTML = photo.tags.map((t) => `<span>${t}</span>`).join('');

  updateModalLikeUI(photoId);
  renderModalComments(photo);

  document.getElementById('photoModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closePhotoModal() {
  document.getElementById('photoModal').classList.add('hidden');
  document.body.style.overflow = '';
  currentModalPhotoId = null;
}

function initGalleryAndModal() {
  renderGallery('all');

  // 筛选胶囊点击
  document.getElementById('filterBar').addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    document.querySelectorAll('.filter-pill').forEach((el) => el.classList.remove('active'));
    pill.classList.add('active');
    renderGallery(pill.dataset.filter);
  });

  // 城市邮票点击 -> 自动筛选并滚动到相册
  document.getElementById('passportGrid').addEventListener('click', (e) => {
    const card = e.target.closest('.stamp-card');
    if (!card) return;
    const city = card.dataset.city;
    const mapToFilter = { 北京: '北大', 武汉: '武汉', 深圳: '深港', 香港: '深港' };
    const targetFilter = mapToFilter[city] || 'all';

    document.querySelectorAll('.filter-pill').forEach((el) => {
      el.classList.toggle('active', el.dataset.filter === targetFilter);
    });
    renderGallery(targetFilter);
    audioEngine.playTone(784, 0.18, 0.08, 'triangle');
    document.getElementById('gallery').scrollIntoView({ behavior: 'smooth' });
  });

  // 瀑布流卡片点击（点赞或打开详情）
  document.getElementById('xhsMasonry').addEventListener('click', (e) => {
    const likeBtn = e.target.closest('.xhs-like-btn');
    if (likeBtn) {
      e.stopPropagation();
      togglePhotoLike(likeBtn.dataset.likeId);
      return;
    }
    const card = e.target.closest('.xhs-card');
    if (card) {
      openPhotoModal(card.dataset.photoId);
    }
  });

  // Hero 拍立得也能点击查看大图
  document.querySelectorAll('.hero-visual .polaroid').forEach((el) => {
    el.addEventListener('click', () => openPhotoModal(el.dataset.photoId));
  });

  // 弹窗交互
  document.getElementById('modalCloseBtn').addEventListener('click', closePhotoModal);
  document.getElementById('modalBackdrop').addEventListener('click', closePhotoModal);
  document.getElementById('modalLikeBtn').addEventListener('click', () => {
    if (currentModalPhotoId) togglePhotoLike(currentModalPhotoId);
  });

  document.getElementById('commentForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!currentModalPhotoId) return;
    const input = document.getElementById('commentInput');
    const text = input.value.trim();
    if (!text) return;

    if (!commentsMap[currentModalPhotoId]) commentsMap[currentModalPhotoId] = [];
    commentsMap[currentModalPhotoId].push({
      text,
      time: '小寿星刚刚贴上'
    });
    saveStore('comments', commentsMap);
    input.value = '';
    audioEngine.playTone(987.77, 0.2, 0.09, 'triangle');
    const photo = PHOTOS.find((p) => p.id === currentModalPhotoId);
    if (photo) renderModalComments(photo);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && currentModalPhotoId) closePhotoModal();
  });
}

// ==================== 3. 互动吹蜡烛 & 许愿瓶 ====================
let micStream = null;
let micAnimId = null;

function initBirthdayCake() {
  const candles = Array.from(document.querySelectorAll('.candle'));
  const cakeScene = document.getElementById('cakeScene');
  const skyStars = document.getElementById('wishSkyStars');
  const instruction = document.getElementById('cakeInstruction');
  const micStatus = document.getElementById('micStatus');

  // 生成星空小星星
  for (let i = 0; i < 24; i++) {
    const s = document.createElement('span');
    s.className = 'sky-star';
    s.textContent = i % 3 === 0 ? '✦' : '✨';
    s.style.left = `${4 + Math.random() * 92}%`;
    s.style.top = `${6 + Math.random() * 58}%`;
    s.style.animationDelay = `${Math.random() * 2.5}s`;
    skyStars.appendChild(s);
  }

  function checkAllBlown() {
    const remaining = candles.filter((c) => c.classList.contains('lit')).length;
    if (remaining === 0) {
      cakeScene.classList.add('wish-mode');
      instruction.textContent = '🎉 蜡烛全部吹灭啦！闭上眼睛许下 20 岁的愿望，一定会全部实现 ✨';
      audioEngine.playSuccessFanfare();
      confetti.burst(100);
      stopMicListening();
    }
  }

  function blowCandle(candleEl) {
    if (!candleEl.classList.contains('lit')) return;
    candleEl.classList.remove('lit');
    candleEl.classList.add('just-blown');
    audioEngine.playTone(580, 0.14, 0.06, 'sine');
    setTimeout(() => candleEl.classList.remove('just-blown'), 1100);
    checkAllBlown();
  }

  candles.forEach((c) => {
    c.addEventListener('click', () => blowCandle(c));
  });

  document.getElementById('blowAllBtn').addEventListener('click', () => {
    candles.forEach((c, idx) => {
      setTimeout(() => blowCandle(c), idx * 120);
    });
  });

  document.getElementById('relightBtn').addEventListener('click', () => {
    candles.forEach((c) => c.classList.add('lit'));
    cakeScene.classList.remove('wish-mode');
    instruction.textContent = '蜡烛重新点亮啦 🔥 点击蜡烛或对着麦克风吹气吧！';
    audioEngine.playTone(720, 0.18, 0.08, 'triangle');
  });

  function stopMicListening() {
    if (micAnimId) cancelAnimationFrame(micAnimId);
    micAnimId = null;
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
  }

  document.getElementById('micBlowBtn').addEventListener('click', async () => {
    if (micStream) {
      stopMicListening();
      micStatus.textContent = '已关闭麦克风检测 🎤';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micStatus.textContent = '当前浏览器不支持麦克风吹气，直接点击「一口气吹灭蜡烛」就好啦 💨';
      return;
    }
    try {
      micStatus.textContent = '🎤 麦克风已开启！深吸一口气，对着麦克风轻轻吹气吧~';
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaStreamSource(micStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const detect = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
        if (avg > 42) {
          const litCandles = candles.filter((c) => c.classList.contains('lit'));
          if (litCandles.length > 0) {
            blowCandle(litCandles[0]);
            micStatus.textContent = '💨 吹灭了一根！继续吹~';
          }
        }
        if (micStream) micAnimId = requestAnimationFrame(detect);
      };
      detect();
    } catch {
      micStatus.textContent = '没有获取到麦克风权限没关系，直接点蜡烛一样超有仪式感 🕯️✨';
    }
  });

  // 许愿瓶
  const wishInput = document.getElementById('wishInput');
  const wishListEl = document.getElementById('wishList');
  let wishes = loadStore('wishes', ['✨ 20岁天天开心、吃不胖、永远被爱包围']);

  function renderWishes() {
    wishListEl.innerHTML = wishes.map((w) => `<span class="wish-tag">${escapeHtml(w)}</span>`).join('');
  }

  document.getElementById('saveWishBtn').addEventListener('click', () => {
    const val = wishInput.value.trim();
    if (!val) {
      wishInput.focus();
      return;
    }
    wishes.unshift(`🌠 ${val}`);
    saveStore('wishes', wishes);
    wishInput.value = '';
    renderWishes();
    audioEngine.playSuccessFanfare();
    confetti.burst(55);
  });

  wishInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('saveWishBtn').click();
  });

  renderWishes();
}

// ==================== 4. 夸夸扭蛋机 & 兑换券 ====================
function initGachaAndCoupons() {
  const dome = document.getElementById('gachaDome');
  const btn = document.getElementById('gachaBtn');
  const capsule = document.getElementById('droppedCapsule');
  const resultEl = document.getElementById('gachaResult');
  let lastIndex = -1;
  let busy = false;

  btn.addEventListener('click', () => {
    if (busy) return;
    busy = true;
    dome.classList.add('shaking');
    audioEngine.playTone(523.25, 0.14, 0.08, 'triangle');
    setTimeout(() => audioEngine.playTone(659.25, 0.14, 0.08, 'triangle'), 140);
    setTimeout(() => audioEngine.playTone(783.99, 0.14, 0.08, 'triangle'), 280);

    setTimeout(() => {
      dome.classList.remove('shaking');
      let idx = Math.floor(Math.random() * GACHA_MESSAGES.length);
      if (idx === lastIndex) idx = (idx + 1) % GACHA_MESSAGES.length;
      lastIndex = idx;

      const msg = GACHA_MESSAGES[idx];
      capsule.textContent = msg.emoji;
      capsule.classList.remove('pop');
      void capsule.offsetWidth;
      capsule.classList.add('pop');

      resultEl.innerHTML = `
        <span class="gacha-result-tag">${msg.emoji} ${msg.tag}</span>
        <p class="gacha-result-text">${msg.text}</p>
      `;
      audioEngine.playTone(1046.5, 0.35, 0.11, 'triangle');
      confetti.burst(35);
      busy = false;
    }, 680);
  });

  // 宠爱兑换券
  let claimedMap = loadStore('coupons', {});
  const couponsGrid = document.getElementById('couponsGrid');

  function renderCoupons() {
    couponsGrid.innerHTML = COUPONS.map((c) => {
      const claimed = !!claimedMap[c.id];
      return `
        <button type="button" class="coupon-ticket ${claimed ? 'claimed' : ''}" data-coupon-id="${c.id}">
          <span class="coupon-emoji">${c.emoji}</span>
          <div class="coupon-info">
            <h4>${c.title}</h4>
            <p>${c.desc}</p>
          </div>
          <span class="coupon-status">${claimed ? '已收入囊中 💖' : '点击领取'}</span>
        </button>
      `;
    }).join('');
  }

  couponsGrid.addEventListener('click', (e) => {
    const ticket = e.target.closest('.coupon-ticket');
    if (!ticket) return;
    const id = ticket.dataset.couponId;
    claimedMap[id] = !claimedMap[id];
    saveStore('coupons', claimedMap);
    renderCoupons();
    if (claimedMap[id]) {
      audioEngine.playSuccessFanfare();
      confetti.burst(40);
    }
  });

  renderCoupons();
}

// ==================== 5. 火漆信封情书 ====================
function initLoveLetter() {
  const wrapper = document.getElementById('envelopeWrapper');
  const sealBtn = document.getElementById('waxSealBtn');
  const closeBtn = document.getElementById('closeLetterBtn');

  sealBtn.addEventListener('click', () => {
    wrapper.classList.add('opened');
    closeBtn.classList.remove('hidden');
    audioEngine.playSuccessFanfare();
    confetti.burst(70);
  });

  closeBtn.addEventListener('click', () => {
    wrapper.classList.remove('opened');
    closeBtn.classList.add('hidden');
    audioEngine.playTone(523.25, 0.16, 0.08, 'sine');
  });
}

// ==================== 6. 全局贴纸点击特效与导航 ====================
function initGlobalDelights() {
  // 撒花按钮
  document.getElementById('celebrateBtn').addEventListener('click', () => {
    audioEngine.playSuccessFanfare();
    confetti.burst(110);
  });

  // 旅行团《永远都会在》BGM 切换与轻柔音量滑块
  audioEngine.initAudioElement();
  document.getElementById('musicToggleBtn').addEventListener('click', () => {
    audioEngine.toggleMusicBox();
  });

  const volumeSlider = document.getElementById('volumeSlider');
  if (volumeSlider) {
    volumeSlider.value = String(CONFIG.DEFAULT_BGM_VOLUME);
    volumeSlider.addEventListener('input', (e) => {
      audioEngine.setVolume(e.target.value);
    });
  }

  // 互动罗小黑 × 小樱浮动挂件
  const xiaoheiQuotes = [
    '喵~ 张子轩 20 岁生日快乐，绝对没问题的！🌸',
    '小黑带着比丢来蹭蹭寿星啦 🐾💚',
    '隐藏着星星力量的钥匙啊，保佑子轩天天开心 ⭐',
    '正在轻声播放旅行团《永远都会在》💿',
    '20 岁也要像小樱一样元气满满呀 🎀'
  ];
  let quoteIdx = 0;
  let bubbleTimer = null;
  const xiaoheiBtn = document.getElementById('xiaoheiPetBtn');
  const xiaoheiBubble = document.getElementById('xiaoheiBubble');
  if (xiaoheiBtn && xiaoheiBubble) {
    xiaoheiBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      xiaoheiBubble.textContent = xiaoheiQuotes[quoteIdx % xiaoheiQuotes.length];
      quoteIdx++;
      xiaoheiBubble.classList.remove('hidden');
      audioEngine.playTone(987.77, 0.16, 0.035, 'triangle');
      if (bubbleTimer) clearTimeout(bubbleTimer);
      bubbleTimer = setTimeout(() => xiaoheiBubble.classList.add('hidden'), 3200);
    });
  }

  // 点击任意处冒出可爱小贴纸（小樱樱花 + 罗小黑爪印 + 爱心）
  const cuteEmojis = ['🌸', '💗', '⭐', '🐾', '🎀', '✨', '🍒'];
  let lastPopTime = 0;
  document.addEventListener('click', (e) => {
    const now = Date.now();
    if (now - lastPopTime < 140) return;
    lastPopTime = now;

    const el = document.createElement('span');
    el.className = 'click-heart';
    el.textContent = cuteEmojis[Math.floor(Math.random() * cuteEmojis.length)];
    el.style.left = `${e.clientX}px`;
    el.style.top = `${e.clientY}px`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 920);
  });

  // 滚动高亮当前导航胶囊（同步桌面端 & 手机端底部栏）
  const sections = ['hero', 'footprint', 'gallery', 'cake-section', 'gacha-section', 'letter-section', 'secret-section'];
  const navLinks = document.querySelectorAll('.nav-pill');
  const mobileNavLinks = document.querySelectorAll('.m-nav-item');

  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY + 140;
    let current = 'hero';
    for (const id of sections) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden') && el.offsetTop <= scrollY) current = id;
    }
    navLinks.forEach((link) => {
      link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
    });
    mobileNavLinks.forEach((link) => {
      link.classList.toggle('active', link.dataset.target === current);
    });
  }, { passive: true });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ==================== 启动初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
  initLockScreen();
  initExhibitionProgress();
  initGalleryAndModal();
  initBirthdayCake();
  initGachaAndCoupons();
  initLoveLetter();
  initGlobalDelights();
});
