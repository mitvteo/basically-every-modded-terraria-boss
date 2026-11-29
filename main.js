/** @type {HTMLCanvasElement} */
const main = document.getElementById('main');
const ctx = main.getContext('2d');

const audio = new AudioContext();

let currentController = null;
let buffer;
(async () => {
	buffer = await audio.decodeAudioData(await (await fetch('last.mp3')).arrayBuffer());
})();
let bgm;

let sfx = {};
let imgs = {};

[
	'death.flac',
	'shatter.mp3',
	'glass.mp3',
	'swing.wav',
	'terra.wav',
	'roar.mp3',
	'implode.mp3',
	'final.mp3'
].forEach(async v => {
	sfx[v] = await audio.decodeAudioData(await (await fetch(`assets/sounds/${v}`)).arrayBuffer());
});

[
	'beam.png',
	'blade.png'
].forEach(async v => {
	imgs[v] = new Image();
	imgs[v].src = `assets/images/${v}`;
});

// JAVASCRIPT GIVE US A NATIVE LERP FUNCTION PLEASEEEEEE
const lerp = (a, b, t) => a * (1 - t) + b * t;
const clamp = (a, m, n) => Math.min(Math.max(a, m), n);

const rpc = () => {
	const angle = Math.random() * 2 * Math.PI;
	const r = Math.sqrt(Math.random());
	const x = r * Math.cos(angle);
	const y = r * Math.sin(angle);

	return { x, y };
}
const rp = () => {
	const angle = Math.random() * 2 * Math.PI;
	const x = Math.cos(angle);
	const y = Math.sin(angle);

	return { x, y };
}

const waitUntil = async (predicateFn) => {
	while (!predicateFn()) {
		await new Promise(resolve => setTimeout(resolve, 50));
	}

	return true;
};

function rectToCorners(rect) {
	const cos = Math.cos(-rect.r);
	const sin = Math.sin(-rect.r);
	const w2 = rect.w / 2;
	const h2 = rect.h / 2;

	return [
		{
			x: rect.x + (-w2 * cos - -h2 * sin),
			y: rect.y + (-w2 * sin + -h2 * cos)
		},
		{
			x: rect.x + (w2 * cos - -h2 * sin),
			y: rect.y + (w2 * sin + -h2 * cos)
		},
		{
			x: rect.x + (w2 * cos - h2 * sin),
			y: rect.y + (w2 * sin + h2 * cos)
		},
		{
			x: rect.x + (-w2 * cos - h2 * sin),
			y: rect.y + (-w2 * sin + h2 * cos)
		}
	];
}

function projectCorners(c, a) {
	let min = Infinity;
	let max = -Infinity;

	for (let i = 0; i < c.length; i++) {
		const dot = c[i].x * a.x + c[i].y * a.y;
		if (dot < min) min = dot;
		if (dot > max) max = dot;
	}

	return { min, max };
}

// note to self: this is centered rectangle!!!! same for drawing rectangles!!
function collision(rect1, rect2) {
	if (rect1.r == 0 && rect2.r == 0) {
		return simpleCollision(rect1, rect2);
	}

	rect1 = rectToCorners(rect1);
	rect2 = rectToCorners(rect2);

	const axes = [
		{ x: rect1[1].x - rect1[0].x, y: rect1[1].y - rect1[0].y },
		{ x: rect1[1].x - rect1[2].x, y: rect1[1].y - rect1[2].y },
		{ x: rect2[1].x - rect2[0].x, y: rect2[1].y - rect2[0].y },
		{ x: rect2[1].x - rect2[2].x, y: rect2[1].y - rect2[2].y }
	];

	for (let i = 0; i < axes.length; i++) {
		const a = axes[i];
		const length = Math.sqrt(a.x * a.x + a.y * a.y);
		const normAxis = { x: a.x / length, y: a.y / length };

		const proj1 = projectCorners(rect1, normAxis);
		const proj2 = projectCorners(rect2, normAxis);

		if ((proj1.max < proj2.min || proj2.max < proj1.min)) {
			return false;
		}
	}

	return true;
}
function simpleCollision(rect1, rect2) {
	// this bad but i think objects take up more memory idk how to fix i come back later
	const left1 = rect1.x - rect1.w * 0.5;
	const right1 = rect1.x + rect1.w * 0.5;
	const bottom1 = rect1.y - rect1.h * 0.5;
	const top1 = rect1.y + rect1.h * 0.5;
	const left2 = rect2.x - rect2.w * 0.5;
	const right2 = rect2.x + rect2.w * 0.5;
	const bottom2 = rect2.y - rect2.h * 0.5;
	const top2 = rect2.y + rect2.h * 0.5;
	return (
		left1 < right2 &&
		right1 > left2 &&
		bottom1 < top2 &&
		top1 > bottom2
	);
}

const easing = {};
{
	function merge(x, a, b) {
		return (x < 0.5) ? (a(x * 2) / 2) : (b(x * 2 - 1) / 2 + 0.5);
	}

	// ease linear
	easing[0] = x => x;

	// ease quad
	easing[1] = x => x * x;
	easing[2] = x => 1 - (1 - x) * (1 - x);
	easing[3] = x => merge(x, easing[1], easing[2]);
	easing[4] = x => merge(x, easing[2], easing[1]);

	// ease cubic
	easing[5] = x => x * x * x;
	easing[6] = x => 1 - Math.pow(1 - x, 3);
	easing[7] = x => merge(x, easing[5], easing[6]);
	easing[8] = x => merge(x, easing[6], easing[5]);

	// ease quart
	easing[9] = x => x * x * x * x;
	easing[10] = x => 1 - Math.pow(1 - x, 4);
	easing[11] = x => merge(x, easing[9], easing[10]);
	easing[12] = x => merge(x, easing[10], easing[9]);

	// ease quint
	easing[13] = x => x * x * x * x * x;
	easing[14] = x => 1 - Math.pow(1 - x, 5);
	easing[15] = x => merge(x, easing[13], easing[14]);
	easing[16] = x => merge(x, easing[14], easing[13]);

	// ease sine
	easing[17] = x => 1 - Math.cos((x * Math.acos(-1)) / 2);
	easing[18] = x => Math.sin((x * Math.acos(-1)) / 2);
	easing[19] = x => merge(x, easing[17], easing[18]);
	easing[20] = x => merge(x, easing[18], easing[17]);

	// ease expo
	easing[21] = x => x == 0 ? 0 : Math.pow(2, 10 * x - 10);
	easing[22] = x => 1 - (x == 1 ? 0 : Math.pow(2, 10 * (1 - x) - 10));
	easing[23] = x => merge(x, easing[21], easing[22]);
	easing[24] = x => merge(x, easing[22], easing[21]);

	// ease circ
	easing[25] = x => 1 - Math.sqrt(1 - Math.pow(x, 2));
	easing[26] = x => Math.sqrt(1 - Math.pow(x - 1, 2));
	easing[27] = x => merge(x, easing[25], easing[26]);
	easing[28] = x => merge(x, easing[26], easing[25]);

	// ease elastic
	easing[29] = x => 2.70158 * x * x * x - 1.70158 * x * x;
	easing[30] = x => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
	easing[31] = x => merge(x, easing[29], easing[30]);
	easing[32] = x => merge(x, easing[30], easing[29]);

	// ease back
	easing[33] = x => x == 0 ? 0 : (x == 1 ? 1 : (-Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * (2 * Math.acos(-1)) / 3)));
	easing[34] = x => x == 0 ? 0 : (x == 1 ? 1 : (Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * (2 * Math.acos(-1)) / 3) + 1));
	easing[35] = x => merge(x, easing[33], easing[34]);
	easing[36] = x => merge(x, easing[34], easing[33]);

	// ease none
	easing[37] = x => x < 0.5 ? 0 : 1
}

function ease(a, n) {
	return easing[a](Math.min(Math.max(n, 0), 1));
}

let dialogues = {
	a: [
		"The world, blighted by the evils of this Earth.",
		"The determination of the fallen against him were in vain.",
		"A brave one stood out against the rest...",
		"You.",
		"One among the strongest within this treacherous land.",
		"After all had given up hope, will you?",
		"The path forward will be unforgiving and yields despair.",
		"Good luck."
	],
	b: [
		"Shall we try again?",
	],
	c: [
		"Let's not give up just yet." //ref
	],
	d: [
		"One more chance?"
	],
}

const TIMESCALE = 1; // funny purposes

let pepTalk = true;
let pepTalkInfo = {
	line: 0,
	lineStart: performance.now() + 1000,
	content: dialogues.a,
	closeTime: 0,
	closed: false
};

const camera = {
	x: 0,
	y: 0,
	zoom: 1,
	toBoss: 0
}

function getWorldPosition(pos) {
	const [width, height] = [main.width, main.height];
	const zoomMult = height / 720 * camera.zoom;
	return { x: (pos.x - camera.x) * zoomMult + width / 2, y: -(pos.y - camera.y) * zoomMult + height / 2 };
}

// note to self: this is centered rectangle!!!! same for rect collisions!!
function rotrect(rect, override, useRect) {
	const [width, height] = [main.width, main.height];
	const zoomMult = height / 720 * camera.zoom;
	const transform = ctx.getTransform();
	ctx.translate((rect.x - camera.x) * zoomMult + width / 2, -(rect.y - camera.y) * zoomMult + height / 2);
	ctx.rotate(rect.r);
	ctx[useRect ? "rect" : "fillRect"]((override?.w ?? rect.w) * zoomMult * -0.5, (override?.h ?? rect.h) * zoomMult * -0.5, (override?.w ?? rect.w) * zoomMult, (override?.h ?? rect.h) * zoomMult);
	ctx.setTransform(transform);
}

function rect(x, y, w, h, useRect, center) {
	const [width, height] = [main.width, main.height];
	const zoomMult = height / 720 * camera.zoom;
	ctx[useRect ? "rect" : "fillRect"]((x - camera.x) * zoomMult - (center ? (w * zoomMult / 2) : 0) + width / 2, -(y - camera.y) * zoomMult + height / 2 - (center ? (h * zoomMult / 2) : 0), w * zoomMult, h * zoomMult);
}
function line(x1, y1, x2, y2) {
	const [width, height] = [main.width, main.height];
	const zoomMult = height / 720;
	ctx.moveTo((x1 - camera.x) * zoomMult + width / 2, -(y1 - camera.y) * zoomMult + height / 2);
	ctx.lineTo((x2 - camera.x) * zoomMult + width / 2, -(y2 - camera.y) * zoomMult + height / 2);
}

function letter(t, x, y, r) {
	const init = ctx.getTransform();

	ctx.translate(x, y);
	ctx.rotate(r);
	ctx.fillText(t, 0, 0);

	ctx.setTransform(init);
}

let ashbourneMode = false;
let easy = false;

let clicking = false;
let clicked = false;
const plr = {
	x: 0,
	y: 0,
	vx: 0,
	vy: 0,
	hp: 100,
	iframes: 0,
	dashDir: null,
	lastDashPress: 0,
	dashCD: 0,
	willDash: false,
	attacking: 0,
	facing: false,
}
const maxBossHP = 30000;
const boss = {
	x: 0,
	y: 0,
	vx: 0,
	vy: 0,
	hp: maxBossHP,
	hpLerp: 0,
	roar: true,
	lastHit: 0,
	focus: 1,
	rotation: 0,
	iframes: 0,
	reachedSecondPhase: false,
	reachedFinisher: false,
}

let mx = 0;
let my = 0;

document.addEventListener('mousedown', e => {
	if (e.button === 2) {
		const dir = plr.vx > 0;
		plr.dashDir = dir;
		plr.willDash = true;
		plr.lastDashPress = 0;
	} else if (e.button === 0) {
		clicking = true;
		clicked = true;
		keysDown.add('LMB');
	}
});
document.addEventListener('mouseup', e => {
	if (e.button === 0) {
		clicking = false;
		keysDown.delete('LMB');
	}
});
document.addEventListener('mousemove', e => {
	mx = e.clientX - main.clientWidth / 2;
	my = -(e.clientY - main.clientHeight / 2);
});

let keysDown = new Set();

document.addEventListener('contextmenu', e => {
	e.preventDefault();
});

const keyOverrides = {
	'ArrowUp': 'KeyW',
	'ArrowDown': 'KeyS',
	'ArrowLeft': 'KeyA',
	'ArrowRight': 'KeyD',
}

document.addEventListener('keydown', e => {
	e.preventDefault();
	const code = keyOverrides[e.code] ?? e.code;
	if (!keysDown.has(code)) {
		keysDown.add(code);
		if (e.code == "KeyP" && e.shiftKey && !ashbourneMode) {
			ashbourneMode = true;
			alert("ashbourne mode enabled! good luck. this will disable upon refresh \n(lazily scrapped together after release)")
		}
		if (e.code == "KeyR" && e.shiftKey && !easy) {
			easy = true;
			document.getElementById("finish").src = "invalid.png";
			alert("easy mode enabled, no gravity + no screenshake!!!!! hopefully thissll help this will disable upon refresh \n(lazily scrapped together after release)")
		}
	}
});
document.addEventListener('keyup', e => {
	e.preventDefault();
	const code = keyOverrides[e.code] ?? e.code;
	keysDown.delete(code);
});

window.addEventListener("gamepadconnected", (e) => {
	currentController = e.gamepad.index;
});

window.addEventListener("gamepaddisconnected", (e) => {
	if (currentController === e.gamepad.index) {
		currentController = null;
	}
});

const bgmGain = audio.createGain();
bgmGain.gain.value = 1;
bgmGain.connect(audio.destination);

async function startMusic(t) {
	if (bgm) bgm.stop();
	bgm = audio.createBufferSource();
	await waitUntil(() => !!buffer);
	bgm.buffer = buffer;
	bgm.loop = true;
	bgm.playbackRate.value = TIMESCALE;
	bgmGain.gain.value = 1;
	bgm.connect(bgmGain);
	bgm.start(t ?? 0);
}
const sounds = new Set();
function sound(n, t, v) {
	const s = audio.createBufferSource();
	const g = audio.createGain();
	g.gain.value = v ?? 1;
	s.buffer = sfx[n];
	s.connect(g);
	s.playbackRate.value = TIMESCALE;
	g.connect(audio.destination);
	s.start(0, t ?? 0);
	s.onended = () => {
		sounds.delete(s);
		s.disconnect();
		g.disconnect();
	};
	sounds.add(s);
}
function stopAllSounds() {
	sounds.forEach(s => {
		s.stop();
	})
}
function stopMusic(t) {
	if (bgm) bgm.stop();
}

const particles = new Set();

class Particle {
	constructor(data) {
		data.l /= TIMESCALE;
		this.data = data;
		this.start = performance.now();
	}

	get expired() {
		return performance.now() > this.start + this.data.l;
	}

	draw() {
		const data = this.data;
		const t = (performance.now() - this.start) / data.l;
		const lp = ease(data.easepos ?? 0, t);
		const ls = ease(data.easesize ?? 0, t);
		const size = lerp(data.ss, data.es, ls);
		ctx.beginPath();
		rect(lerp(data.s.x, data.e?.x ?? data.s.x, lp), lerp(data.s.y, data.e?.y ?? data.s.y, lp), size, size * (data.sr ?? 1), true, true);
		if (data.additive) {
			ctx.globalCompositeOperation = 'lighter';
		}
		if (data.clr) {
			ctx.fillStyle = data.clr;
			ctx.fill();
		}
		if (data.stroke) {
			ctx.strokeStyle = data.stroke;
			ctx.lineWidth = data.lw;
			ctx.stroke();
		}
		if (data.additive) {
			ctx.globalCompositeOperation = 'source-over';
		}
	}
}

const plrCollision = { x: plr.x, y: plr.y, w: 16, h: 24, r: 0 };
const bossCollision = { x: plr.x, y: plr.y, w: 16, h: 24, r: 0 };
let f = 0; // btw physics runs at 120 fps
let lastDraw = undefined;
let fin = false;

class Attack {
	constructor(lifetime) {
		this.start = f;
		this.lifetime = lifetime;
	}

	get expired() {
		return f > this.start + this.lifetime;
	}
}

function dmg(amt) {
	if (plr.iframes <= 0) {
		amt *= 0.75; // quick nerf
		plr.hp -= amt;
		plr.iframes = 120;
		sound('glass.mp3', null, 6);
		ss += 350;

		particles.add(new DmgIndicator(plr.x, plr.y, Math.floor(amt), false, true));

		for (let _ = 0; _ < 15; _++) {
			const { x, y } = rp();
			particles.add(new Particle({
				s: { x: plr.x, y: plr.y },
				e: { x: plr.x + x * 96, y: plr.y + y * 96 },
				ss: 24 * Math.random(), es: 0,
				easepos: 10, easesize: 10,
				l: Math.random() * 1000 + 1000,
				clr: "#fff"
			}));
		}
	}
}

function dmgBoss(amt, crit) {
	if (boss.iframes <= 0) {
		if (atk < 0) {
			amt = 0;
		}
		boss.hp -= amt;
		boss.iframes = 30;
		boss.lastHit = performance.now();
		ss += 50;

		particles.add(new DmgIndicator(boss.x, boss.y, Math.floor(amt), crit, false));

		for (let _ = 0; _ < 30; _++) {
			const { x, y } = rp();
			let ox = 0;
			let oy = 0;
			let o = Math.floor(Math.random() * 4);
			switch (o) {
				case 0: ox = 1; break;
				case 1: oy = 1; break;
				case 2: ox = -1; break;
				case 3: oy = -1; break;
			}
			ox *= Math.random();
			oy *= Math.random();
			particles.add(new Particle({
				s: { x: boss.x, y: boss.y },
				e: { x: boss.x + x * 12 + ox * 96, y: boss.y + y * 12 + oy * 96 },
				ss: 24 * Math.random(), es: 0,
				easepos: 10, easesize: 10,
				l: Math.random() * 500 + 500,
				clr: "#8f8", additive: true
			}));
		}
	}
}

function angle(current, target) {
	let d = (target - current) % Math.PI * 2;
	if (d < -Math.PI) d += Math.PI * 2;
	if (d > Math.PI) d -= Math.PI * 2;
	return d;
}

class AttackMissile extends Attack {
	constructor() {
		super(660);
		this.x = boss.x;
		this.y = boss.y;
		const { x, y } = rp();
		this.vx = x * 25;
		this.vy = y * 25;
		this.points = [];
		this.collision = { w: 0, h: 0, r: 0 };
		this.boom = false;
		ss += 50;
		sound("shatter.mp3", 0, 1);
	}

	update() {
		const target = Math.atan2(plr.y - this.y, plr.x - this.x) + (Math.random() - 0.5) * 1;
		this.vx += Math.cos(target) * 0.35 * (ashbourneMode ? 0.8 : 1);
		this.vy += Math.sin(target) * 0.35 * (ashbourneMode ? 0.8 : 1);
		this.x += this.vx;
		this.y += this.vy;
		this.vx *= 0.990;
		this.vy *= 0.990;
		this.collision.x = this.x;
		this.collision.y = this.y;
		let inRange = collision(plrCollision, this.collision) || collision(swordhitbox, this.collision);
		if (((f - this.start) >= 600 || inRange) && !this.boom) {
			this.boom = true;
			this.collision.w = 128;
			this.collision.h = 128;
			const hit = collision(plrCollision, this.collision);
			if (hit) {
				dmg(35);
			}
			for (let _ = 0; _ < 15; _++) {
				const { x, y } = rp();
				particles.add(new Particle({
					s: { x: this.x, y: this.y },
					e: { x: this.x + x * 160, y: this.y + y * 160 },
					ss: 128 * Math.random(), es: 0,
					easepos: 10, easesize: 10,
					l: Math.random() * 750 + 1000,
					clr: "#f80"
				}));
			}
			ss += 25;
			sound("shatter.mp3", 0, 1.5);
			if (boss.reachedSecondPhase) {
				for (let i = 0; i < 8; i++) {
					attacks.add(new AttackBulletValley((i / 8) * Math.PI * 2, {x: this.x, y: this.y}));
				}
			}
		}
	}

	draw() {
		if (lastDraw !== "missile") {
			lastDraw = "missile";
		}
		if (!this.boom) {
			ctx.fillStyle = "#fb8";
			ctx.strokeStyle = "#fff";

			for (let _ = 0; _ < 2; _++) {
				const { x, y } = rp();
				particles.add(new Particle({
					s: { x: this.x, y: this.y },
					e: { x: this.x + x * 96, y: this.y + y * 96 },
					ss: 24 * Math.random(), es: 0,
					easepos: 10, easesize: 10,
					l: Math.random() * 1000 + 1000,
					clr: "#fb88"
				}));
			}
			rect(this.x, this.y, 24, 24, false, true);
		}
	}
}

let bulletValleyRot = 0;
class AttackBulletValley extends Attack {
	constructor(force, pos) {
		super(2000);
		this.x = pos?.x ?? boss.x;
		this.y = pos?.y ?? boss.y;
		bulletValleyRot += 0.3 + Math.PI;
		this.rot = force ?? ((Math.random() > 0.9) ? (Math.random() * Math.PI * 2) : bulletValleyRot);
		this.hitbox = { w: 8, h: 8, r: 0 };
	}

	update() {
		this.x += Math.cos(this.rot) * 4.5;
		this.y += Math.sin(this.rot) * 4.5;
		this.hitbox.x = this.x;
		this.hitbox.y = this.y;
		const hit = collision(plrCollision, this.hitbox);
		if (hit) {
			dmg(14);
		}
	}

	draw() {
		if (lastDraw !== "bulletvalley") {
			lastDraw = "bulletvalley";
			ctx.fillStyle = "#fff";
		}
		rect(this.x, this.y, 12, 12, false, true)
	}
}

class AttackSafeZone extends Attack {
	constructor(x, y, i, size) {
		super(360 + i);
		this.x = x;
		this.y = y;
		this.size = size;
		this.boom = false;
		this.offset = i;
	}

	update() {
		if (!this.boom && f > (this.offset + this.start + 240)) {
			this.boom = true;
			const dist = Math.hypot(this.x - plr.x, this.y - plr.y) * 15;
			if (dist / 15 < 1000) {
				const vol = (1 / dist) * 1200 * 5;
				sound('implode.mp3', null, Math.min(vol, 3));
				sound('shatter.mp3', null, Math.min(vol / 2, 3));
			}
			const hit = collision(plrCollision, {x: this.x, y: this.y, w: this.size, h: this.size, r: 0});
			if (hit) {
				dmg(30);
			}
		}
	}

	draw() {
		if (lastDraw !== "safezone") {
			lastDraw = "safezone";
			ctx.strokeStyle = "#fff";
			ctx.fillStyle = "#fff";
			ctx.lineWidth = 2;
		}
		if (!this.boom && f > (this.start + this.offset)) {
			const t = (f - (this.start + this.offset)) / 240;
			ctx.beginPath();
			const s = ease(10, t * 3);
			rotrect({x: this.x, y: this.y, w: (this.size - 32) * s, h: (this.size - 32) * s, r: ease(34, t * 3) * Math.PI * 0.5}, null, true);
			ctx.stroke();
		} else if (this.boom) {
			const t = ((f - (this.start + this.offset)) - 240) / 60;
			ctx.globalAlpha = 1 - ease(10, t);
			rect(this.x, this.y, this.size, this.size, false, true);
			ctx.globalAlpha = 1;
		}
	}
}

class AttackCutter extends Attack {
	constructor(silent) {
		super(300);
		this.sr = Math.random() * Math.PI * 2;
		this.er = this.sr + Math.random() * Math.PI * 0 + 20 * (Math.random() > 0.5 ? -1 : 1);
		this.amt = Math.floor(Math.random() * (ashbourneMode ? 8 : 4) + 1);
		this.boom = false;
		this.silent = silent;
		const { x, y } = rp();
		this.x = plr.x + x * 160;
		this.y = plr.y + y * 160;
		this.hitboxes = [];
		for (let i = 0; i < this.amt; i++) {
			this.hitboxes[i] = { x: this.x, y: this.y, w: 5000, h: 96, r: 0 };
		}
	}

	update() {
		const t = (f - this.start) / 240;
		if (t < 1) {
			for (let i = 0; i < this.amt; i++) {
				this.hitboxes[i].r = (Math.PI / this.amt) * i + 8 / (t * 260 + 1) * this.er + this.sr;
			}
		}
		if (t >= 1 && !this.boom) {
			this.boom = true;
			let hit = false
			for (let i = 0; i < this.amt; i++) {
				if (collision(plrCollision, this.hitboxes[i])) hit = true;
			}
			if (hit) {
				dmg(40);
			}
			if (!this.silent) {
				ss += 300;
				sound("shatter.mp3", 0, 3);
			}
		}
	}

	draw() {
		if (lastDraw !== "cutter") {
			lastDraw = "cutter";
		}
		const t = (f - this.start) / 240;
		if (t > 1) {
			ctx.fillStyle = "#f55";
			const s1 = 1 - ease(14, (t - 1) * 3);
			const o = { h: s1 * 120, w: 5000 };
			for (let i = 0; i < this.amt; i++) {
				rotrect(this.hitboxes[i], o);
			}
		} else {
			ctx.fillStyle = "#fff";
			const s1 = ease(13, t);
			const s2 = ease(14, t);
			const o = { h: s1 * 96, w: s2 * 5000 };
			for (let i = 0; i < this.amt; i++) {
				rotrect(this.hitboxes[i], o);
			}
		}
	}
}

class AttackFinisher extends Attack {
	constructor() {
		super(1500);
		this.sr = Math.random() * Math.PI * 2;
		this.amt = ashbourneMode ? 16 : 8;
		this.boom = false;
		sound('final.mp3', 0.124, 2)
		this.x = boss.x;
		this.y = boss.y;
		this.hitboxes = [];
		for (let i = 0; i < this.amt; i++) {
			this.hitboxes[i] = { x: this.x, y: this.y, w: 50000, h: 128, r: 0 };
		}
	}

	update() {
		const t = (f - this.start) / 120;
		for (let i = 0; i < this.amt; i++) {
			this.hitboxes[i].r = (Math.PI / this.amt) * i + this.sr + t * 0.2;
		}
		if (t > 5.5) {
			ss += 10;
			let hit = false;
			for (let i = 0; i < this.amt; i++) {
				if (collision(plrCollision, this.hitboxes[i])) hit = true;
			}
			if (hit) {
				dmg(1000);
			}
			if (!this.boom) {
				this.boom = true;
				ss += 10000;
			}
			if (t > 12.5) fin = true;
		}
	}

	draw() {
		if (lastDraw !== "finisher") {
			lastDraw = "finisher";
		}
		const t = (f - this.start) / 120;
		if (t < 5.5) {
			ctx.fillStyle = "#f008";
			const s1 = ease(21, t / 4) - ease(14, (t - 4) / 1.5);
			const o = { h: s1 * 128, w: 50000 };
			for (let i = 0; i < this.amt; i++) {
				rotrect(this.hitboxes[i], o);
			}
		} else {
			const o = { h: 140, w: 50000 };
			ctx.fillStyle = "#fff";
			for (let i = 0; i < this.amt; i++) {
				rotrect(this.hitboxes[i], o);
			}
			ctx.fillStyle = "#fff4";
			for (let i = 0; i < 50; i++) {
				rotrect({ x: this.x, y: this.y, w: 6, h: 50000, r: Math.random() * Math.PI * 2 });
			}
		}
	}
}

class AttackShatter extends Attack {
	constructor(i, ult) {
		const delay = ult ? 1 : 0.25;
		const length = ult ? 180 : 120;
		super(length + i * delay + 120);
		this.delay = delay;
		this.length = length;
		this.i = i;
		this.ult = ult;
		this.x = Math.random() * 4800 - 2400;
		this.y = Math.random() * 2400;
		this.boom = false;
	}

	update() {
		if (f >= (this.length + this.i * this.delay + this.start) && !this.boom) {
			this.boom = true;
			const s = this.ult ? 500 : 250;
			const hit = collision(plrCollision, { x: this.x, y: this.y, w: s, h: s, r: 0 });
			if (hit) {
				dmg(30);
			}
			const dist = Math.hypot(this.x - plr.x, this.y - plr.y) * 15;
			if (dist / 15 < 1000) {
				const vol = (1 / dist) * (this.ult ? 2400 : 400) * 5;
				sound("shatter.mp3", 0, Math.min(vol, 3));
			}
			ss += this.ult ? 5 : 1.5;

			for (let _ = 0; _ < 5; _++) {
				const { x, y } = rp();
				particles.add(new Particle({
					s: { x: this.x, y: this.y },
					e: { x: this.x + x * 200, y: this.y + y * 200 },
					ss: s * Math.random(), es: 0,
					easepos: 10, easesize: 10,
					l: Math.random() * 500 + 500,
					clr: "#f558"
				}));
			}
		}
	}

	draw() {
		if (lastDraw !== "shatter") {
			ctx.strokeStyle = "#fff";
			ctx.lineWidth = 1.5;
			lastDraw = "shatter";
		}
		const t = (f - this.start - this.i * this.delay) / this.length;
		const t2 = (f - this.start - this.i * this.delay - this.length) / 60;
		const s = this.ult ? 500 : 250;
		if (t > 0 && t < 1) {
			const rs1 = ease(14, t) * s;
			const rs2 = ease(5, t) * s;
			ctx.beginPath();
			rect(this.x, this.y, rs1, rs1, true, true);
			ctx.stroke();
			ctx.fillStyle = "#fff4";
			ctx.fill();
			ctx.fillStyle = "#fff";
			rect(this.x, this.y, rs2, rs2, false, true);
		} else if (t > 1) {
			ctx.fillStyle = "#f55";
			const rs1 = s - ease(14, t2) * s;
			rect(this.x, this.y, rs1, rs1, false, true);
		}
	}
}
// why not jsut reuse the attack class it works
class TerraBeam extends Attack {
	constructor(dir) {
		super(70);
		this.dir = dir;
		this.x = plr.x + Math.cos(this.dir) * 50;
		this.y = plr.y + Math.sin(this.dir) * 50;
		this.dmg = 85;
		this.speed = 1;
		this.collision = { w: 75, h: 200, r: dir };
	}

	update() {
		this.x += Math.cos(this.dir) * 25 * this.speed;
		this.y -= Math.sin(this.dir) * 25 * this.speed;
		this.collision.x = this.x;
		this.collision.y = this.y;
		this.speed *= 0.98;

		if (boss.iframes <= 0 && collision(this.collision, bossCollision)) {
			const crit = Math.random() <= 0.04;
			// according to the wiki the Terra Blade projectile DOES deal 1.5x damage than swing
			const dmg = this.dmg * (Math.random() * 0.15 + 1) * (crit ? 2 : 1) * 1.5;
			this.dmg *= 0.75; // but to balance it it gets reduced by 25% (the boss DOES sometimes re enter the hitbox)
			dmgBoss(dmg, crit);
		}

		const r = (Math.random() - 0.5) * 300;
		const sx = this.x + Math.sin(this.dir) * r;
		const sy = this.y + Math.cos(this.dir) * r;
		particles.add(new Particle({
			s: { x: sx, y: sy },
			e: { x: sx, y: sy },
			ss: 8 * (1 - (1 - Math.random()) ** 3), es: 0,
			easepos: 10, easesize: 0,
			l: 150 + Math.random() * 250,
			clr: "#8f8", additive: true
		}));
	}

	draw() {
		const [width, height] = [main.width, main.height];
		const zoomMult = height / 720 * camera.zoom;
		const t = (f - this.start) / 70;
		const size = 1 - ease(13, t);
		const iw = imgs['beam.png'].width * zoomMult / 1.75 * size;
		const ih = imgs['beam.png'].height * zoomMult / 1.75 * size;
		const transform = ctx.getTransform();
		ctx.translate((this.collision.x - camera.x) * zoomMult + width / 2, -(this.collision.y - camera.y) * zoomMult + height / 2);
		ctx.rotate(this.collision.r + 0.1);
		ctx.globalCompositeOperation = "lighter";
		ctx.globalAlpha = clamp(t * 4, 0, 1);
		ctx.drawImage(imgs['beam.png'], iw / -2, ih / -2, iw, ih);
		ctx.globalAlpha = 1;
		ctx.globalCompositeOperation = "source-over";
		ctx.setTransform(transform);
	}
}

class DmgIndicator {
	constructor(x, y, amt, crit, ow) {
		this.x = x;
		this.y = y;
		{
			const { x, y } = rp();
			this.goalx = x * (crit ? 48 : 24);
			this.goaly = y * 5 + (crit ? 48 : 60);
		}
		this.rot = (Math.random() - 0.5) * 0.2;
		this.goalrot = (Math.random() - 0.5) * 0.2;
		this.amt = amt;
		this.crit = crit;
		this.ow = ow;
		this.start = performance.now();
	}

	get expired() {
		return (performance.now() - this.start) > (this.crit ? 2200 : 1100);
	}

	draw() {
		const sizeMult = main.height / 25;
		const lifetime = (this.crit ? 2200 : 1100);
		const t = (performance.now() - this.start) / lifetime;
		const s = ease(14, t) || 0;
		if (t > 0.8) {
			const rt = (t - 0.8) / 0.2;
			ctx.globalAlpha = 1 - rt;
		}
		const { x, y } = getWorldPosition({ x: this.x + this.goalx * s, y: this.y + this.goaly * s });
		ctx.font = this.crit ? `${Math.floor(sizeMult * 1.5)}px pixel` : `${Math.floor(sizeMult)}px pixel`;
		ctx.fillStyle = "#0008";
		letter(this.amt, x + sizeMult / 8, y + sizeMult / 8, this.rot + this.goalrot * s);
		ctx.fillStyle = this.crit ? "#FF641E" : (this.ow ? "#FF505A" : "#FFA050");
		letter(this.amt, x, y, this.rot + this.goalrot * s);
		if (t > 0.8) {
			ctx.globalAlpha = 1;
		}
	}
}

let atk = 0;
let ss = 0;
let ssAdd = 0;
const swordhitbox = { w: 48, h: 128 };

let attacks = new Set();

let stopwatch = 0;

function physics() {
	f++;

	plr.hp += 1 / 120;
	plr.hp = Math.min(plr.hp, 100);

	ss *= 0.91;

	if (plr.iframes > 0) {
		plr.iframes--;
	}

	// player movement
	if (keysDown.has("Minus")) {
		camera.zoom /= 1.02;
		camera.zoom = Math.max(0.5, camera.zoom);
	}
	if (keysDown.has("Equal")) {
		camera.zoom *= 1.02;
		camera.zoom = Math.min(2, camera.zoom);
	}
	if (keysDown.has("KeyA")) plr.vx -= 1;
	if (keysDown.has("KeyD")) plr.vx += 1;
	if (keysDown.has("KeyW") || keysDown.has("Space")) plr.vy += easy ? 1 : 0.5;
	if (keysDown.has("KeyS")) plr.vy -= easy ? 1 : 0.4;
	if (plr.willDash && plr.dashCD <= 0) {
		plr.willDash = false;
		plr.dashCD = 180;
		plr.iframes = Math.max(plr.iframes, 25);
	}

	if (plr.attacking > 0) plr.attacking--;
	if (clicking && plr.attacking <= 0) {
		plr.attacking = 25;
		plr.facing = mx > 0;
		attacks.add(new TerraBeam(Math.atan2(-my, mx)));
		sound('swing.wav', null, 2);
		sound('terra.wav', null, 2);
	}

	if (plr.dashCD > 0) {
		if (plr.dashCD > 165) {
			plr.vx = (25 - (180 - plr.dashCD)) * (plr.dashDir ? 1 : -1);
			particles.add(new Particle({
				s: { x: plr.x, y: plr.y },
				ss: 24, es: 24,
				sr: 3 / 2,
				easepos: 0, easesize: 0,
				l: 50,
				clr: "#fff8"
			}));
		}
		plr.dashCD--;
	}
	plr.vx *= 0.85;
	plr.x += plr.vx;
	if (easy) {
		plr.vy *= 0.85;
	} else {
		plr.vy -= 0.2;
		plr.vy *= 0.95;
	}
	plr.y += plr.vy;
	if (plr.y < 0 && plr.vy < 0) {
		plr.y = 0;
		plr.vy = 0;
	}
	if (plr.y > 2400 - 18 && plr.vy > 0) {
		plr.y = 2400 - 18;
		plr.vy = 0;
	}
	if (plr.x < -2400 + 12 && plr.vx < 0) {
		plr.x = -2400 + 12;
		plr.vx = 0;
	}
	if (plr.x > 2400 - 12 && plr.vx > 0) {
		plr.x = 2400 - 12;
		plr.vx = 0;
	}

	const facingMult = (plr.facing ? 1 : -1)
	swordhitbox.r = (2.5 - 3.6 * ((plr.attacking - 5) / 20)) * facingMult;
	swordhitbox.x = plr.x + Math.sin(swordhitbox.r) * 72;
	swordhitbox.y = plr.y + Math.cos(swordhitbox.r) * 72;
	if (boss.iframes > 0) boss.iframes--;
	if (boss.iframes <= 0 && plr.attacking > 5 && collision(swordhitbox, bossCollision)) {
		const crit = Math.random() <= 0.04; // it just like terraria!!!
		const dmg = 85 * (Math.random() * 0.15 + 1) * (crit ? 2 : 1);
		dmgBoss(dmg, crit);
	}

	if (plr.attacking > 5) {
		ss += 1;
		for (let _ = 0; _ < 2; _++) {
			const r = (Math.random() - 0.5) * facingMult;
			const d = Math.random();
			const d2 = Math.random() * 35 + 150;
			const x = plr.x + Math.sin(swordhitbox.r + r) * d2;
			const y = plr.y + Math.cos(swordhitbox.r + r) * d2;
			const x2 = plr.x + Math.sin(swordhitbox.r + r + 0.3 * d * facingMult) * d2;
			const y2 = plr.y + Math.cos(swordhitbox.r + r + 0.3 * d * facingMult) * d2;

			particles.add(new Particle({
				s: { x, y },
				e: { x: x2, y: y2 },
				ss: 8 * (1 - (1 - Math.random()) ** 3), es: 0,
				easepos: 10, easesize: 0,
				l: 150 + Math.random() * 250,
				clr: "#8f8", additive: true
			}));
		}
	}

	if (f % 12 === 0 && plr.vy !== 0) {
		const { x, y } = rp();
		let ox = (Math.random() - 0.5) * 24;
		particles.add(new Particle({
			s: { x: plr.x + ox, y: plr.y - 18 },
			e: { x: plr.x + ox + x * 24, y: plr.y - 54 - Math.abs(y) * 96 },
			ss: 10 * Math.random(), es: 0,
			easepos: 10, easesize: 10,
			l: Math.random() * 1000 + 1000,
			clr: "#fff"
		}));
	}

	let focus = 1;
	atk++;
	if (atk > 3800) {
		atk = 0;
		boss.roar = false;
	}

	const phase = boss.hp <= (maxBossHP / 2);
	if (phase && !boss.reachedSecondPhase) {
		boss.reachedSecondPhase = true;
		atk = -1000;
	}
	if (boss.roar) {
		ssAdd = ease(11, (atk + 810) / 50) - ease(11, (atk + 600) / 1250);
		camera.toBoss = ease(11, (atk + 925) / 150) - ease(11, (atk + 200) / 150);
	} else {
		ssAdd = 0;
		camera.toBoss = 0;
	}
	if (Math.random() <= ssAdd) {
		const { x, y } = rpc();
		particles.add(new Particle({
			s: { x: boss.x + x, y: boss.y - 18 },
			e: { x: boss.x + x + x * 1024, y: boss.y + y * 1024 },
			ss: 48 * (1 - (1 - Math.random()) ** 3), es: 0,
			easepos: 10, easesize: 0,
			l: 500 + Math.random() * 1200,
			clr: "#f006", additive: true
		}));
	}

	if (atk == -800) {
		sound('roar.mp3', null, 2);
	}
	let dist = 0;

	if (atk < 0) {
		focus = 0.01;
		boss.roar = true;
	}

	if (boss.hp <= 0 && !boss.reachedFinisher) {
		boss.hp = 0;
		boss.iframes = 1000;
		boss.reachedFinisher = true;
		atk = 0;
	}

	if (boss.reachedFinisher) {
		bgmGain.gain.value = clamp(1 - atk / 800, 0, 1);
		focus = 0;
		if (atk == 480) {
			attacks.add(new AttackFinisher());
		}
	} else {
		if (boss.reachedSecondPhase && atk == 0) {
			attacks.add(new AttackMissile());
		}

		for (let n = 0; n <= 360; n += (phase ? 90 : 120)) {
			if (atk == n) {
				boss.rotation += (Math.random() - 0.5) * 3;
				for (let i = 0; i < ((atk == 360) ? 50 : 125) * (ashbourneMode ? 2 : 1); i++) {
					attacks.add(new AttackShatter(i * (ashbourneMode ? 0.5 : 1), atk == 360));
				}
				break;
			}
		}

		if (boss.reachedSecondPhase && atk == 650) {
			attacks.add(new AttackMissile());
		}
		for (let n = 600; n < 1200; n += (phase ? 100 : 150)) {
			if (atk == n) {
				boss.rotation += (Math.random() - 0.5) * 3;
				attacks.add(new AttackCutter());
				attacks.add(new AttackCutter(), true);
				if (ashbourneMode) attacks.add(new AttackCutter(), true);
				break;
			}
		}

		if (atk == 1300) {
			boss.rotation += (Math.random() - 0.5) * 3;
		}
		if (atk > 1300 && atk < 1900) {
			dist += 200;
		}
		if (atk > 1400 && atk < 1900) {
			if (atk % 3 !== 0 || phase) attacks.add(new AttackBulletValley());
			focus = 0.001;
		}

		for (let n = 0; n < (phase ? 6 : 3); n++) {
			if (atk == 2100 + n * (phase ? 10 : 15)) {
				attacks.add(new AttackMissile());
				break;
			}
		}

		for (let n = 2250; n < 3400; n += (phase ? 260 : 340)) {
			if (atk == n) {
				const s = (300 + Math.random() * 100) * (ashbourneMode ? 0.6 : 1);
				for (let x = -2600; x <= 2600; x += s) {
					for (let y = 0; y < 4800; y += s) {
						if (Math.random() < 0.75) {
							attacks.add(new AttackSafeZone(x, y, Math.random() * 60, s));
						}
					}
				}
				break;
			}
		}
	}

	boss.focus = lerp(boss.focus, focus, 0.01);
	boss.rotation += (Math.random() - 0.5) * 0.05;
	boss.hpLerp = lerp(boss.hpLerp, boss.hp, 0.05);

	const targetx = plr.x + Math.cos(boss.rotation) * (320 + dist) + (Math.random() - 0.5) * 48;
	const targety = plr.y + Math.sin(boss.rotation) * (320 + dist) + (Math.random() - 0.5) * 48;
	boss.vx = lerp(boss.vx, (targetx - boss.x) * 0.1, 0.02 * focus);
	boss.vy = lerp(boss.vy, (targety - boss.y) * 0.1, 0.02 * focus);
	boss.x += boss.vx * focus;
	boss.y += boss.vy * focus;
	bossCollision.x = boss.x;
	bossCollision.y = boss.y;

	camera.x = lerp(plr.x, boss.x, camera.toBoss) + (Math.random() - 0.5) * (ss + ssAdd * 50) * (easy ? 0 : 1);
	camera.y = lerp(plr.y, boss.y, camera.toBoss) + (Math.random() - 0.5) * (ss + ssAdd * 50) * (easy ? 0 : 1);

	plrCollision.x = plr.x;
	plrCollision.y = plr.y;

	attacks.forEach(a => {
		a.update();
		if (a.expired) attacks.delete(a);
	})
}

const keyOverlay = [
	{ k: ['KeyW', 'Space'], p: [1, 1] },
	{ k: ['KeyA'], p: [0, 0] },
	{ k: ['KeyS'], p: [1, 0] },
	{ k: ['KeyD'], p: [2, 0] },
	{ k: ['LMB'], p: [2, 1] },
];

const keyboardHints = [
	'w/space - fly',
	'a/d - move',
	's - fast fall',
	'rmb - dash',
	'lmb - attack',
	'mouse - aim ranged attack',
	'+/- - zoom in/out'
]

let controllerState = {
	proceed: false,
	dash: false
}

let lastFrame = performance.now();
let lastUpdate = 0;
function draw() {
	const now = performance.now();
	const delta = now - lastFrame;
	lastFrame = now;

	if (currentController !== null) {
		const gamepads = navigator.getGamepads();
		const gp = gamepads[currentController];

		if (gp) {
			const btns = gp.buttons
				.map((btn, idx) => (btn.pressed ? idx : null))
				.filter((idx) => idx !== null);

			const leftStickX = gp.axes[0];
			const leftStickY = gp.axes[1];
			const rightStickX = gp.axes[2] || gp.axes[4];
			const rightStickY = gp.axes[3] || gp.axes[5];

			if (btns.includes(1) || btns.includes(2) || btns.includes(3) || leftStickY < -0.3 || btns.includes(6)) {
				keysDown.add('KeyW');
			} else {
				keysDown.delete('KeyW');
			}

			if (btns.includes(8)) keysDown.add('KeyMinus');
			else keysDown.delete('KeyMinus');
			if (btns.includes(8)) keysDown.add('KeyEquals');
			else keysDown.delete('KeyEquals');

			if (leftStickX > 0.3) keysDown.add('KeyD');
			else keysDown.delete('KeyD');
			if (leftStickX < -0.3) keysDown.add('KeyA');
			else keysDown.delete('KeyA');

			if (leftStickY > 0.3) keysDown.add('KeyS');
			else keysDown.delete('KeyS');
			if (btns.includes(7)) clicking = true;
			else clicking = false;

			if (btns.includes(0) || btns.includes(1) || btns.includes(2) || btns.includes(3) || btns.includes(4) || btns.includes(5) || btns.includes(6) || btns.includes(7)) {
				if (!controllerState.proceed) {
					controllerState.proceed = true;
					clicked = true;
				}
			} else {
				controllerState.proceed = false;
			}
			if (btns.includes(0) || btns.includes(4) || btns.includes(5)) {
				if (!controllerState.dash) {
					controllerState.dash = true;
					plr.willDash = true;
					plr.dashDir = (leftStickX > -0.3);
				}
			} else {
				controllerState.dash = false;
				plr.willDash = false;
			}
			
			mx = rightStickX * 50;
			my = rightStickY * -50;
			

		}
	}

	const [width, height] = [main.width, main.height] = [main.clientWidth * devicePixelRatio, main.clientHeight * devicePixelRatio];

	if (pepTalk) {
		ctx.fillStyle = "#000";
		ctx.fillRect(0, 0, width, height);

		ctx.fillStyle = "#fff";
		const sizeMult = Math.floor(height / 30) / 24;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.font = `${Math.floor(height / 30)}px pixel`;
		let at = (now - pepTalkInfo.lineStart) / 1000 * 40;
		let currentLine = pepTalkInfo.content[pepTalkInfo.line];
		if (currentLine && clicked && !pepTalkInfo.closed) {
			if ((at - 15) > currentLine.length) {
				pepTalkInfo.line++;
				pepTalkInfo.lineStart = now;
				currentLine = pepTalkInfo.content[pepTalkInfo.line];
				at = 0;
				if (!currentLine) {
					pepTalkInfo.closed = true;
					pepTalkInfo.closeTime = now;
				}
			} else {
				pepTalkInfo.lineStart = -1000000;
			}
		}
		pepTalkInfo.content.forEach((line, i) => {
			if (i <= pepTalkInfo.line) {
				ctx.globalAlpha = 1;
				line.split("").forEach((char, i2) => {
					if (i2 < at || pepTalkInfo.line > i) {
						const t = performance.now() / 400 + i2 + i * 0.8;
						let h = 1;
						if (pepTalkInfo.line === i) {
							ctx.globalAlpha = ease(2, (at - i2) / 10);
							h = ease(34, (at - i2) / 25);
						}
						letter(
							char,
							width / 2 + i2 * 14 * sizeMult + Math.sin(t) * 1.5 * sizeMult - (line.length + 0.5) * 14 * sizeMult / 2,
							height / 2 + Math.cos(t) * 1.5 * sizeMult + i * 32 * sizeMult + 20 - h * 20 - pepTalkInfo.content.length * 32 * sizeMult / 2,
							0 + Math.sin(t + 0.8) * 0.1,
						)
					}
				})
			}
		});
		ctx.globalAlpha = 1;
		if (!pepTalkInfo.closed && currentLine && (at - 15) > currentLine.length) {
			const y = height / 2 + pepTalkInfo.line * 32 * sizeMult - pepTalkInfo.content.length * 32 * sizeMult / 2 + 50 * sizeMult + Math.abs(Math.sin(performance.now() / 100)) * -4 * sizeMult;
			ctx.fillStyle = "#fff";
			ctx.beginPath();
			ctx.moveTo(width / 2 - 8 * sizeMult, y);
			ctx.lineTo(width / 2 + 8 * sizeMult, y);
			ctx.lineTo(width / 2, y + 8 * sizeMult);
			ctx.closePath();
			ctx.fill();
		}

		if (pepTalkInfo.closed) {
			ctx.globalAlpha = (now - pepTalkInfo.closeTime) / 2000;
			ctx.fillStyle = "#000";
			ctx.fillRect(0, 0, width, height);
			if ((now - pepTalkInfo.closeTime) >= 2000) {
				pepTalk = false;
				startMusic(audio.currentTime + 2 / TIMESCALE);
				pepTalkInfo.line = 0;
				pepTalkInfo.closed = false;
				lastUpdate = performance.now();
				boss.hp = maxBossHP;
				boss.hpLerp = 0;
				atk = -1000;
				ss = 0;
				plr.hp = 100;
				plr.iframes = boss.iframes = boss.x = boss.vx = boss.vy = plr.x = plr.y = plr.vx = plr.vy = 0;
				boss.y = 500;
				boss.reachedFinisher = false;
				boss.reachedSecondPhase = false;
				attacks.clear();
				stopwatch = 0;
			}
		}
	} else {
		while (true) {
			if (lastUpdate > performance.now()) break;
			lastUpdate += 1000 / (120 * TIMESCALE);
			stopwatch += 1 / 120;
			physics();
		}

		if (plr.hp <= 0) {
			pepTalk = true;
			pepTalkInfo.lineStart = now + 1000;
			pepTalkInfo.content = dialogues[['b', 'c', 'd'][Math.floor(Math.random() * 3)]];
			ctx.fillStyle = "#fff";
			ctx.fillRect(0, 0, width, height);

			stopMusic();
			stopAllSounds();
			sound('death.flac', null, 3);
		} else {
			const [width, height] = [main.width, main.height];
			const zoomMult = height / 720 * camera.zoom;

			const sizeMult = height / 2000;
			ctx.fillStyle = "#000";
			ctx.fillRect(0, 0, width, height);
			ctx.fillStyle = "#fff";
			ctx.globalAlpha = (plr.iframes <= 0) ? 1 : (Math.sin(now / 75) * 0.25 + 0.5);
			rect(plr.x - 12, plr.y + 18, 24, 36);
			ctx.globalAlpha = 1;

			ctx.fillStyle = "#222";
			rect(camera.x - 1600, -18, 3200, 1600);
			ctx.fillStyle = "#333";
			rect(camera.x - 1600, -18, 3200, 2);
			ctx.fillStyle = "#444";
			for (let i = -50; i < 50; i++) {
				rect((Math.floor(camera.x / 54) + i) * 54 - 1, -18, 2, 16);
			}

			if (plr.attacking > 5) {
				{
					const transform = ctx.getTransform();
					const iw = imgs['beam.png'].width * zoomMult / 1.75;
					const ih = imgs['beam.png'].height * zoomMult / 1.75;
					ctx.translate(
						(plr.x + Math.sin(swordhitbox.r - (plr.facing ? 0.25 : -0.25)) * 96 - camera.x) * zoomMult + width / 2,
						-(plr.y + Math.cos(swordhitbox.r - (plr.facing ? 0.25 : -0.25)) * 96 - camera.y) * zoomMult + height / 2
					);
					ctx.rotate(swordhitbox.r - Math.PI * 0.5 * (plr.facing ? 1 : -1));
					if (!plr.facing) {
						ctx.scale(-1, 1);
					}
					ctx.globalCompositeOperation = "lighter";
					ctx.globalAlpha = 0 + clamp((26 - plr.attacking) / 5, 0, 1) - clamp((10 - plr.attacking) / 5, 0, 1);
					ctx.drawImage(imgs['beam.png'], iw / -2, ih / -2, iw, ih);
					ctx.globalAlpha = 1;
					ctx.globalCompositeOperation = "source-over";
					ctx.setTransform(transform);
				}
				{
					const transform = ctx.getTransform();
					const iw = imgs['blade.png'].width * zoomMult / 2.5;
					const ih = imgs['blade.png'].height * zoomMult / 2.5;
					ctx.translate((swordhitbox.x - camera.x) * zoomMult + width / 2, -(swordhitbox.y - camera.y) * zoomMult + height / 2);
					ctx.rotate(swordhitbox.r - Math.PI * 0.25 * (plr.facing ? 1 : -1));
					if (!plr.facing) {
						ctx.scale(-1, 1);
					}
					ctx.drawImage(imgs['blade.png'], iw / -2, ih / -2, iw, ih);
					ctx.setTransform(transform);
				}
			}

			lastDraw = null;
			attacks.forEach(a => {
				a.draw();
			});

			ctx.fillStyle = "#f00";
			rect(boss.x - 12, boss.y + 18, 24, 36);
			ctx.globalCompositeOperation = 'lighter';
			ctx.fillStyle = "#f008";
			rotrect({ x: boss.x, y: boss.y, w: 5000, h: 24 * ssAdd, r: (now * TIMESCALE) / 350 });
			rotrect({ x: boss.x, y: boss.y, w: 5000, h: 24 * ssAdd, r: (now * TIMESCALE) / 350 + Math.PI * 0.5 });
			rotrect({ x: boss.x, y: boss.y, w: 5000, h: 24 * ssAdd, r: -0.5 - (now * TIMESCALE) / 350 });
			rotrect({ x: boss.x, y: boss.y, w: 5000, h: 24 * ssAdd, r: -0.5 - (now * TIMESCALE) / 350 + Math.PI * 0.5 });
			ctx.globalCompositeOperation = 'source-over';

			ctx.save();
			ctx.beginPath();
			ctx.rect(0, 0, width, height)
			rect(-2400, 2400, 4800, 9600, true);
			ctx.clip('evenodd'); // why is it called this when it can be called invert
			ctx.globalAlpha = 0.25;
			ctx.fillStyle = "#48b";
			ctx.fillRect(0, 0, width, height);
			ctx.globalAlpha = 0.25 + Math.sin(performance.now() / 500) * 0.1;
			ctx.translate(width / 2, height / 2);
			ctx.rotate(Math.PI * 0.25);
			for (let i = -50; i < 50; i++) {
				ctx.fillRect(-width * 2, i * 100 * sizeMult + ((performance.now() / 2 * TIMESCALE) % 100) * sizeMult, width * 4, 40 * sizeMult);
			}
			ctx.restore();
			ctx.beginPath();
			ctx.globalAlpha = 1;
			rect(-2400, 2400, 4800, 9600, true);
			ctx.strokeStyle = "#48b";
			ctx.lineWidth = height / 200;
			ctx.stroke();

			ctx.fillStyle = "#800";
			ctx.fillRect(width * 0.25, height / 30, (width * 0.5), height / 30);
			ctx.fillStyle = "#f33";
			ctx.fillRect(width * 0.25, height / 30, (width * 0.5) * boss.hpLerp / maxBossHP, height / 30);
			ctx.globalAlpha = 1 - ease(14, (performance.now() - boss.lastHit) * TIMESCALE / 500);
			ctx.fillStyle = "#fff";
			ctx.fillRect(width * 0.25, height / 30, (width * 0.5) * boss.hpLerp / maxBossHP, height / 30);
			ctx.globalAlpha = 1;
			{
				const sizeMult = height / 30 / 24;
				ctx.textAlign = "center";
				ctx.textBaseline = "middle";
				ctx.font = `${Math.floor(height / 30)}px pixel`;
				'"AOXERL"'.split("").forEach((v, i) => {
					const t = (now * TIMESCALE) / 250 + i * 140;
					const x = width / 2 + i * 24 * sizeMult + Math.sin(t) * 1.5 * sizeMult - 8.5 * 24 * sizeMult / 2;
					const y = height / 30 * 1.5 + Math.cos(t) * 1.5 * sizeMult;
					const r = 0 + Math.sin(t + 0.8) * 0.1;
					ctx.fillStyle = "#0008";
					letter(v, x + sizeMult * 2, y + sizeMult * 2, r);
					ctx.fillStyle = "#fff";
					letter(v, x, y, r);
				});
			}
			particles.forEach(v => {
				if (v.expired) particles.delete(v);
				else v.draw();
			});

			const {x, y} = getWorldPosition({x: plr.x, y: plr.y});
			ctx.save();
			ctx.translate(x, y);
			const dir = Math.atan2(-mx, -my);
			ctx.rotate(dir);
			ctx.lineWidth = 4;
			ctx.strokeStyle = "#bfb";
			ctx.beginPath();
			ctx.moveTo(-10, 50);
			ctx.lineTo(0, 60);
			ctx.lineTo(10, 50);
			ctx.stroke();
			ctx.restore();

			if (plr.hp <= 99) {
				const { x, y } = getWorldPosition({ x: plr.x, y: plr.y });
				const r = Math.PI * 0.5;
				ctx.lineWidth = 20 * sizeMult;
				ctx.strokeStyle = "#f55";
				ctx.beginPath();
				ctx.arc(x, y, 150 * sizeMult, -r, -r + plr.hp / 100 * 2 * Math.PI);
				ctx.stroke();
			}

			{
				const unit = 150 * sizeMult;
				ctx.strokeStyle = "#fff8";
				ctx.fillStyle = "#fff8";
				ctx.lineWidth = 5 * sizeMult;
				keyOverlay.forEach(b => {
					const [x, y] = b.p;
					ctx.beginPath();
					ctx.rect(unit * 0.05 + x * unit, height - unit * 0.95 - y * unit, unit * 0.9, unit * 0.9);
					ctx.stroke();
					let pressed = false;
					b.k.forEach(k => {
						if (keysDown.has(k)) pressed = true;
					});
					if (pressed) ctx.fill();
				})
			}
		}
	}

	ctx.globalAlpha = 1;
	ctx.fillStyle = "#fff";
	ctx.textAlign = "center";
	ctx.textBaseline = "middle";
	const sizeMult = Math.floor(height / 40) / 24
	ctx.font = `${Math.floor(height / 40)}px pixel`;
	letter(stopwatch.toFixed(2), width / 2, sizeMult * 15, 0);
	ctx.textAlign = "left";
	if (keysDown.has("ControlLeft")) {
		letter(boss.focus.toFixed(2), sizeMult * 15, sizeMult * 15, 0);
	}

	ctx.fillStyle = "#fff6";
	ctx.textAlign = "right";
	keyboardHints.forEach((v, i) => {
		const l = keyboardHints.length - i - 1;
		letter(v, width - sizeMult * 15, height - sizeMult * 30 - l * sizeMult * 30);
	});

	clicked = false;

	if (!fin) {
		requestAnimationFrame(draw);
	} else {
		document.getElementById("finish").classList.add('shown');
	}
}

draw();
