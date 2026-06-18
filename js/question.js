export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;

    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map((a) => this.decodeHtml(a));

    this.allAnswers = this.shuffleAnswers();
    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;

    this._keyHandler = null;
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const arr = [...this.wrongAnswers, this.correctAnswer];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  getDifficultyIcon() {
    const icons = { easy: "fa-face-smile", medium: "fa-face-meh", hard: "fa-skull" };
    return icons[this.quiz.difficulty] || "fa-face-smile";
  }

  displayQuestion() {
    const progress = this.getProgress();
    const answersHTML = this.allAnswers
      .map(
        (ans, i) => `
        <button class="answer-btn" data-answer="${ans.replace(/"/g, "&quot;")}">
          <span class="answer-key">${i + 1}</span>
          <span class="answer-text">${ans}</span>
        </button>`
      )
      .join("");

    this.container.innerHTML = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>
          <div class="stat-badge difficulty ${this.quiz.difficulty}">
            <i class="fa-solid ${this.getDifficultyIcon()}"></i>
            <span>${this.quiz.difficulty}</span>
          </div>
          <div class="stat-badge timer" id="timerBadge">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value" id="timerDisplay">${this.timeRemaining}</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.question}</h2>

        <div class="answers-grid">
          ${answersHTML}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-4 to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value" id="scoreDisplay">${this.quiz.score}</div>
          </div>
        </div>
      </div>`;

    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const buttons = document.querySelectorAll(".answer-btn");
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => this.checkAnswer(btn));
    });

    this._keyHandler = (e) => {
      const validKeys = ["1", "2", "3", "4"];
      if (!validKeys.includes(e.key)) return;
      const idx = parseInt(e.key) - 1;
      const btns = document.querySelectorAll(".answer-btn");
      if (btns[idx]) this.checkAnswer(btns[idx]);
    };
    document.addEventListener("keydown", this._keyHandler);
  }

  removeEventListeners() {
    if (this._keyHandler) {
      document.removeEventListener("keydown", this._keyHandler);
      this._keyHandler = null;
    }
  }

  startTimer() {
    const timerDisplay = document.getElementById("timerDisplay");
    const timerBadge = document.getElementById("timerBadge");

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      if (timerDisplay) timerDisplay.textContent = this.timeRemaining;

      if (this.timeRemaining <= 5 && timerBadge) {
        timerBadge.classList.add("warning");
        this.playBeep();
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    clearInterval(this.timerInterval);
  }

  handleTimeUp() {
    this.answered = true;
    this.removeEventListeners();
    this.highlightCorrectAnswer();

    const answersGrid = document.querySelector(".answers-grid");
    if (answersGrid) {
      const timeUpMsg = document.createElement("div");
      timeUpMsg.className = "time-up-message";
      timeUpMsg.innerHTML = `<i class="fa-solid fa-clock"></i> TIME'S UP!`;
      answersGrid.after(timeUpMsg);
    }

    document.querySelectorAll(".answer-btn").forEach((btn) => btn.classList.add("disabled"));

    this.animateQuestion(600);
  }

 
checkAnswer(choiceElement) {
  if (this.answered) return;
  this.answered = true;
  this.stopTimer();

  const selected = choiceElement.dataset.answer;
  const isCorrect = selected.toLowerCase() === this.correctAnswer.toLowerCase();

  if (isCorrect) {
    choiceElement.classList.add("correct");
    this.quiz.incrementScore();
    const sd = document.getElementById("scoreDisplay");
    if (sd) sd.textContent = this.quiz.score;
    this.playCorrectSound();
  } else {
    choiceElement.classList.add("wrong");
    this.highlightCorrectAnswer();
    this.playWrongSound(); 
  }

  document.querySelectorAll(".answer-btn").forEach(btn => {
    if (btn !== choiceElement && btn.dataset.answer !== this.correctAnswer) {
      btn.classList.add("disabled");
    }
  });

  this.animateQuestion(600);
}

  highlightCorrectAnswer() {
    document.querySelectorAll(".answer-btn").forEach((btn) => {
      if (btn.dataset.answer === this.correctAnswer) {
        btn.classList.add("correct-reveal");
      }
    });
  }

  getNextQuestion() {
    const hasMore = this.quiz.nextQuestion();
    if (hasMore) {
      const nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else {
      this.playWin()
      this.container.innerHTML = this.quiz.endQuiz();
      const playAgainBtn = document.getElementById("playAgainBtn");
      if (playAgainBtn) {
        playAgainBtn.addEventListener("click", this.onQuizEnd);
      }
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = document.querySelector(".question-card");
      if (card) card.classList.add("exit");
      setTimeout(() => this.getNextQuestion(), duration);
    }, 1500);
  }

  playBeep() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.frequency.value = this.timeRemaining <= 5 ? 880 : 440;
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.15);
}


playWrongSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(300, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.4);
}

playCorrectSound() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = "sine";
  osc.frequency.setValueAtTime(784, ctx.currentTime + 0.2);
  gain.gain.setValueAtTime(0.3, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.4);
}

 playWin() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();

  const notes = [
    { freq: 523, start: 0,    dur: 0.15 },
    { freq: 659, start: 0.15, dur: 0.15 },
    { freq: 784, start: 0.3,  dur: 0.15 },
    { freq: 1047,start: 0.45, dur: 0.5  },
  ];

  notes.forEach(({ freq, start, dur }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    gain.gain.setValueAtTime(0.4, ctx.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);

    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + dur + 0.05);
  });
}

}

