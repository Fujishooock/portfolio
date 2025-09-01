let bursts = [];

function setup(){
  window._cnv = createCanvas(10,10);
  resizeToWrap();
  colorMode(HSB, 360, 100, 100, 100);
  background(0);
}

function draw(){
  background(0, 0, 0, 20);
  for (let i = bursts.length - 1; i >= 0; i--){
    const b = bursts[i];
    b.update();
    b.show();
    if (b.dead) bursts.splice(i,1);
  }
}

function mousePressed(){ spawn(mouseX, mouseY); }
function touchStarted(){ if (touches.length) spawn(touches[0].x, touches[0].y); }

function spawn(x, y){
  const hue = random(0, 360);
  bursts.push(new Burst(x, y, hue));
}

class Burst{
  constructor(x, y, h){
    this.particles = [];
    const n = 80;
    for (let i=0;i<n;i++){
      const a = (TWO_PI * i) / n;
      const sp = random(2, 6);
      this.particles.push(new P(x, y, cos(a)*sp, sin(a)*sp, h));
    }
    this.life = 0;
    this.dead = false;
  }
  update(){
    this.life++;
    for (const p of this.particles) p.update();
    if (this.life > 120) this.dead = true;
  }
  show(){ for (const p of this.particles) p.show(); }
}

class P{
  constructor(x, y, vx, vy, h){
    this.x=x; this.y=y; this.vx=vx; this.vy=vy;
    this.h=h; this.a=100; this.g=0.06;
  }
  update(){
    this.vy += this.g;
    this.x += this.vx;
    this.y += this.vy;
    this.a *= 0.97;
  }
  show(){
    noStroke();
    fill(this.h, 80, 100, this.a);
    circle(this.x, this.y, 3);
  }
}

function windowResized(){ resizeToWrap(); }