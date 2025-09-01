let ball, paddleY, speed = 9;

function setup(){
  window._cnv = createCanvas(10,10);
  resizeToWrap();
  frameRate(60);

  ball = { x: width*0.5, y: height*0.4, vx: speed, vy: speed * 0.9, r: max(6, min(width,height)*0.012) };
  paddleY = height * 0.86;
}

function draw(){
  background(0);
  // パドル
  const pw = width*0.26, ph = max(8, height*0.015);
  const px = constrain((touches[0]?.x ?? mouseX), pw/2, width - pw/2);
  noStroke(); fill(255);
  rectMode(CENTER); rect(px, paddleY, pw, ph, 6);

  // ボール
  fill(230);
  circle(ball.x, ball.y, ball.r*2);
  ball.x += ball.vx; ball.y += ball.vy;

  // 壁反射
  if (ball.x < ball.r || ball.x > width - ball.r) ball.vx *= -1;
  if (ball.y < ball.r) ball.vy *= -1;

  // パドル反射
  if (ball.y + ball.r >= paddleY - ph/2 && abs(ball.x - px) <= pw/2){
    ball.vy = -abs(ball.vy);
    const off = (ball.x - px) / (pw/2);
    ball.vx = speed * 1.25 * off;
  }

  // 底でリセット
  if (ball.y - ball.r > height){
    ball.x = width*0.5; ball.y = height*0.4; ball.vx = speed; ball.vy = speed*0.9;
  }
}

function windowResized(){ resizeToWrap(); }