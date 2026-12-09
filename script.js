
    // 1. Get the HTML elements that JavaScript needs to control.
    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    const scoreElement = document.getElementById("score");
    const bestElement = document.getElementById("best");
    const overlay = document.getElementById("gameOverlay");
    const finalScoreElement = document.getElementById("finalScore");
    const startBtn = document.getElementById("startBtn");
    const pauseBtn = document.getElementById("pauseBtn");
    const restartBtn = document.getElementById("restartBtn");

    // 2. The board is divided into equal square cells.
    const cellSize = 20;
    const cellCount = canvas.width / cellSize;

    let snake, food, direction, nextDirection;
    let score = 0;
    let best = Number(localStorage.getItem("snakeBest") || 0);
    let running = false;
    let gameOver = false;
    let lastTime = 0;
    let moveTimer = 0;
    let stepTime = 115; // Smaller number = faster snake.

    bestElement.textContent = best;

    function resetGame() {
      snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
      ];
      direction = { x: 1, y: 0 };
      nextDirection = { x: 1, y: 0 };
      score = 0;
      stepTime = 115;
      scoreElement.textContent = score;
      gameOver = false;
      running = true;
      moveTimer = 0;
      lastTime = 0;
      overlay.hidden = true;
      pauseBtn.textContent = "Pause";
      placeFood();
      draw();
    }

    function placeFood() {
      do {
        food = {
          x: Math.floor(Math.random() * cellCount),
          y: Math.floor(Math.random() * cellCount)
        };
      } while (snake.some(part => part.x === food.x && part.y === food.y));
    }

    function draw() {
      ctx.fillStyle = "#0d1917";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw subtle grid lines.
      ctx.strokeStyle = "#182a25";
      ctx.lineWidth = 1;
      for (let i = 0; i <= cellCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(canvas.width, i * cellSize);
        ctx.stroke();
      }

      // Draw the food.
      ctx.fillStyle = "#ff6868";
      ctx.beginPath();
      ctx.arc(
        food.x * cellSize + cellSize / 2,
        food.y * cellSize + cellSize / 2,
        cellSize * 0.38, 0, Math.PI * 2
      );
      ctx.fill();

      // Draw the snake. The head has a brighter color.
      snake.forEach((part, index) => {
        ctx.fillStyle = index === 0 ? "#a4f4bd" : "#43bd78";
        ctx.beginPath();
        ctx.roundRect(
          part.x * cellSize + 1,
          part.y * cellSize + 1,
          cellSize - 2,
          cellSize - 2,
          5
        );
        ctx.fill();
      });
    }

    function moveSnake() {
      direction = nextDirection;
      const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
      };

      const eating = head.x === food.x && head.y === food.y;
      // If not eating, the tail moves away during this step, so it is safe to enter its old cell.
      const bodyToCheck = eating ? snake : snake.slice(0, -1);
      const hitWall =
        head.x < 0 || head.x >= cellCount ||
        head.y < 0 || head.y >= cellCount;
      const hitSelf = bodyToCheck.some(part => part.x === head.x && part.y === head.y);

      if (hitWall || hitSelf) {
        endGame();
        return;
      }

      snake.unshift(head);

      if (eating) {
        score += 10;
        scoreElement.textContent = score;
        if (score > best) {
          best = score;
          bestElement.textContent = best;
          localStorage.setItem("snakeBest", best);
        }
        stepTime = Math.max(60, stepTime - 2); // Gradually increase difficulty.
        placeFood();
      } else {
        snake.pop();
      }
    }

    function endGame() {
      running = false;
      gameOver = true;
      finalScoreElement.textContent = score;
      overlay.hidden = false;
      restartBtn.focus();
    }

    function gameLoop(timestamp) {
      if (!running) return;
      if (!lastTime) lastTime = timestamp;
      const delta = timestamp - lastTime;
      lastTime = timestamp;
      moveTimer += delta;

      // The snake moves at fixed intervals, even if the screen refresh rate changes.
      while (moveTimer >= stepTime && running) {
        moveSnake();
        moveTimer -= stepTime;
      }
      draw();
      if (running) requestAnimationFrame(gameLoop);
    }

    function startGame() {
      if (gameOver || !snake) resetGame();
      else if (!running) {
        running = true;
        lastTime = 0;
        pauseBtn.textContent = "Pause";
        requestAnimationFrame(gameLoop);
      }
    }

    function togglePause() {
      if (gameOver || !snake) return;
      running = !running;
      pauseBtn.textContent = running ? "Pause" : "Resume";
      if (running) {
        lastTime = 0;
        requestAnimationFrame(gameLoop);
      }
    }

    document.addEventListener("keydown", event => {
      const keyDirections = {
        ArrowUp:    { x: 0, y: -1 },
        ArrowDown:  { x: 0, y: 1 },
        ArrowLeft:  { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 }
      };

      if (keyDirections[event.key]) {
        event.preventDefault();
        const wanted = keyDirections[event.key];
        // Prevent a 180-degree turn into the snake's own body.
        if (wanted.x !== -direction.x || wanted.y !== -direction.y) {
          nextDirection = wanted;
        }
        if (!snake || gameOver) startGame();
      } else if (event.code === "Space") {
        event.preventDefault();
        togglePause();
      }
    });

    startBtn.addEventListener("click", startGame);
    pauseBtn.addEventListener("click", togglePause);
    restartBtn.addEventListener("click", resetGame);

    // Show the ready-to-play board before the first game starts.
    resetGame();
    running = false;
    pauseBtn.textContent = "Pause";
    draw();
  