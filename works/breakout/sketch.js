// ====== モバイル対応ブロック崩し (p5.js) v5 ======
// 変更: クリア時のボタンは "NEXT" / ゲームオーバー時は "RESTART"
//       ラウンドごとにボール速度上昇（1R目も前より速い）

// ---- 調整用パラメータ ----
const PADDLE_BOTTOM_MARGIN = 90;   // 下端からの距離 (px相当 * ui())
const BLOCK_DENSITY = 1;           // 0:少/1:標準増量/2:さらに多め
const BASE_VX = 3.8;               // 1ラウンド目の初速X（前より速め）
const BASE_VY = -4.4;              // 1ラウンド目の初速Y（前より速め・上向きはマイナス）
const ROUND_SPEED_STEP = 0.12;     // ラウンドごとの速度上昇率（+12%/round）例: round2→+12%, round3→+24%...
// 例）もっと速くしたければ BASE_VX/BASE_VY を上げるか、ROUND_SPEED_STEP を 0.15 などに

// 物理
let ballX, ballY, ballVX, ballVY, ballSize, r;
let paddleX, paddleY, paddleW, paddleH, paddleVX;
let accel, friction, maxSpeed;

// レイアウト
let cols, rows, blocks, blockW, blockH, topOffset;
let remainingBlocks = 0;

// 入力
let leftHeld = false;
let rightHeld = false;

// スコア/ラウンド
let score = 0;
let round = 1;

// ゲーム状態: "play" | "over" | "clear"
let gameState = "play";

// ボタン
let btnW, btnH, btnX, btnY;

function setup() {
  createResponsiveCanvas();
  initFieldForRound(); // 初回: round=1
}

function draw() {
  background(0);

  if (gameState === "play") {
    updatePlay();
  } else {
    drawWorldStatic();
    drawEndOverlay();
  }

  drawHUD();
}

// ================== プレイ中の更新 ==================
function updatePlay() {
  // 入力（指/マウス優先）
  if (touches.length > 0 || mouseIsPressed) {
    const tx = touches.length > 0 ? touches[0].x : mouseX;
    const target = constrain(tx, paddleW / 2, width - paddleW / 2);
    paddleX = lerp(paddleX, target, 0.27);
    paddleVX = (target - paddleX) * 0.18;
  } else {
    if (leftHeld)  paddleVX -= accel;
    if (rightHeld) paddleVX += accel;
    if (!leftHeld && !rightHeld) paddleVX *= friction;
    paddleVX = constrain(paddleVX, -maxSpeed, maxSpeed);
    paddleX += paddleVX;
  }
  paddleX = constrain(paddleX, paddleW / 2, width - paddleW / 2);

  // ボール
  ballX += ballVX;
  ballY += ballVY;

  if (ballX - r < 0)        { ballX = r;          ballVX *= -1; }
  if (ballX + r > width)    { ballX = width - r;  ballVX *= -1; }
  if (ballY - r < 0)        { ballY = r;          ballVY *= -1; }

  // 描画
  drawWorldStatic();

  // パドル当たり判定
  if (ballY + r >= paddleY - paddleH / 2 &&
      ballY - r <= paddleY + paddleH / 2 &&
      ballX > paddleX - paddleW / 2 &&
      ballX < paddleX + paddleW / 2 &&
      ballVY > 0) {
    ballY = paddleY - paddleH / 2 - r;
    ballVY *= -1;
    ballVX += paddleVX * 0.22;
    ballVX = constrain(ballVX, -10 * ui(), 10 * ui());
  }

  // ブロック判定
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (!blocks[i][j]) continue;

      const bx = i * blockW + blockW / 2;
      const by = j * blockH + blockH / 2 + topOffset;

      if (ballX + r > bx - blockW / 2 && ballX - r < bx + blockW / 2 &&
          ballY + r > by - blockH / 2 && ballY - r < by + blockH / 2) {

        blocks[i][j] = false;
        remainingBlocks--;
        score += 100; // ★ 1ブロック=100点

        const overlapX = (blockW / 2) - abs(ballX - bx);
        const overlapY = (blockH / 2) - abs(ballY - by);
        if (overlapX < overlapY) {
          ballVX *= -1;
          if (ballX < bx) ballX = bx - blockW / 2 - r;
          else            ballX = bx + blockW / 2 + r;
        } else {
          ballVY *= -1;
          if (ballY < by) ballY = by - blockH / 2 - r;
          else            ballY = by + blockH / 2 + r;
        }
      }
    }
  }

  // クリア/ゲームオーバー
  if (remainingBlocks <= 0) {
    gameState = "clear";   // スコア維持
    layoutButton();
  } else if (ballY - r > height) {
    gameState = "over";
    // 表示上も即リセット
    score = 0;
    round = 0;
    layoutButton();
  }
}

// ====== 共通描画 ======
function drawWorldStatic() {
  // パドル
  noStroke();
  fill(255);
  rectMode(CENTER);
  rect(paddleX, paddleY, paddleW, paddleH, 4 * ui());

  // ボール
  circle(ballX, ballY, ballSize);

  // ブロック
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (!blocks[i][j]) continue;
      const bx = i * blockW + blockW / 2;
      const by = j * blockH + blockH / 2 + topOffset;
      fill(240);
      rect(bx, by, blockW - 4 * ui(), blockH - 4 * ui(), 3 * ui());
    }
  }
}

// ====== HUD（スコア・ラウンド） ======
function drawHUD() {
  fill(255);
  textAlign(LEFT, TOP);
  textSize(16 * ui());
  text(`SCORE: ${score}`, 12 * ui(), 10 * ui());
  text(`ROUND: ${round}`, 12 * ui(), 30 * ui());
}

// ====== 終了オーバーレイとボタン ======
function drawEndOverlay() {
  // 半透明
  push();
  noStroke();
  fill(0, 180);
  rectMode(CORNER);
  rect(0, 0, width, height);
  pop();

  const isClear = (gameState === "clear");
  const msg = isClear ? "CLEAR!" : "GAME OVER";
  const btnLabel = isClear ? "NEXT" : "RESTART";
  const hint = isClear ? "Tap NEXT or press N" : "Tap RESTART or press R";

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(34 * ui());
  text(msg, width / 2, height / 2 - 80 * ui());

  // ボタン
  layoutButton();
  const hovering = isInsideButton(mouseX, mouseY);

  push();
  rectMode(CENTER);
  noStroke();
  fill(hovering ? 255 : 230);
  rect(btnX, btnY, btnW, btnH, 10 * ui());
  fill(0);
  textSize(20 * ui());
  textAlign(CENTER, CENTER);
  text(btnLabel, btnX, btnY);
  pop();

  // 説明
  fill(220);
  textSize(12 * ui());
  text(hint, width / 2, btnY + btnH / 2 + 24 * ui());
}

function layoutButton() {
  btnW = 200 * ui();
  btnH = 56 * ui();
  btnX = width / 2;
  btnY = height / 2 + 10 * ui();
}

function isInsideButton(x, y) {
  return (x >= btnX - btnW / 2 && x <= btnX + btnW / 2 &&
          y >= btnY - btnH / 2 && y <= btnY + btnH / 2);
}

// ===== 入力（キーボード） =====
function keyPressed() {
  if (keyCode === LEFT_ARROW)  leftHeld = true;
  if (keyCode === RIGHT_ARROW) rightHeld = true;

  if (gameState !== "play") {
    if ((gameState === "clear")  && (key === 'n' || key === 'N')) restartGame();
    if ((gameState === "over")   && (key === 'r' || key === 'R')) restartGame();
  }
}
function keyReleased() {
  if (keyCode === LEFT_ARROW)  leftHeld = false;
  if (keyCode === RIGHT_ARROW) rightHeld = false;
}

// マウス／タップでボタン押下
function mousePressed() {
  if (gameState !== "play" && isInsideButton(mouseX, mouseY)) {
    restartGame();
  }
}
function touchEnded() {
  if (gameState !== "play") {
    const t = (touches && touches[0]) ? touches[0] : { x: mouseX, y: mouseY };
    if (isInsideButton(t.x, t.y)) restartGame();
  }
  return false;
}

// ===== リサイズ対応 =====
function windowResized() {
  const prevW = width;
  const prevH = height;
  createResponsiveCanvas();

  const sx = width / prevW;
  const sy = height / prevH;

  paddleX *= sx;
  paddleY *= sy;
  ballX   *= sx;
  ballY   *= sy;

  layoutButton();
}

// ======== ヘルパ ========
let _ui = 1;
function ui() { return _ui; }

function createResponsiveCanvas() {
  const w = windowWidth;
  const h = windowHeight;
  resizeCanvas(w, h, true);

  _ui = constrain(w / 480, 0.6, 2.0);

  // 画面幅ベース
  if (w < 420)      { cols = 8;  rows = 6; }
  else if (w < 720) { cols = 10; rows = 7; }
  else              { cols = 12; rows = 8; }

  // DENSITYで追加
  if (BLOCK_DENSITY >= 1) { cols += 2; rows += 1; }
  if (BLOCK_DENSITY >= 2) { cols += 2; rows += 1; }

  blockW = width / cols;
  blockH = 22 * ui();
  topOffset = 50 * ui();
}

function speedMultiplierForRound() {
  // 1R:1.0, 2R:1.12, 3R:1.24, ...
  return 1 + (max(1, round) - 1) * ROUND_SPEED_STEP;
}

function initFieldForRound() {
  // パドル
  paddleW = 110 * ui();
  paddleH = 16 * ui();
  paddleX = width / 2;
  paddleY = height - PADDLE_BOTTOM_MARGIN * ui();
  paddleVX = 0;
  accel = 1.0 * ui();
  friction = 0.86;
  maxSpeed = 13 * ui();

  // ボール（ラウンドに応じて速く）
  const spd = speedMultiplierForRound();
  ballSize = 16 * ui();
  r = ballSize / 2;
  ballX = width / 2;
  ballY = height * 0.55;
  ballVX = BASE_VX * ui() * spd * (random() < 0.5 ? -1 : 1); // 開始時に左右ランダム
  ballVY = BASE_VY * ui() * spd; // 上向き（マイナス）

  // ブロック
  blocks = Array.from({ length: cols }, () => Array(rows).fill(true));
  remainingBlocks = cols * rows;

  gameState = "play";
  layoutButton();
}

function restartGame() {
  if (gameState === "clear") {
    // NEXT: ラウンド+1（スコア維持）
    round = max(1, round + 1);
    initFieldForRound();
  } else if (gameState === "over") {
    // RESTART: ラウンド/スコアをリセットして1から
    round = 1;
    score = 0;
    initFieldForRound();
  }
}

// スクロール抑止
function touchMoved() { return false; }
