export default class Quiz {
  questions = []
  score = 0
  currentQuestionIndex = 0
  constructor(playeName, category, difficulty, numberOfQuestions) {
    this.playeName = playeName
    this.category = category
    this.difficulty = difficulty
    this.numberOfQuestions = numberOfQuestions
  }

  buildApiUrl() {
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
      type: "multiple"
    })
    if (this.category) {
      params.append("category", this.category)
    }
    return `https://opentdb.com/api.php?${params.toString()}`
  }

  async getQuestions() {
    try {
      const url = this.buildApiUrl()
      const response = await fetch(url)
      const data = await response.json()
      this.questions = data.results
      console.log(this.questions);
    } catch (error) {
      console.log("Failed to get questions");
    }
    return this.questions
  }

  incrementScore() {
    this.score += 1
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex >= this.questions.length) {
      return null

    }
    return this.questions[this.currentQuestionIndex]
    console.log(this.questions[this.currentQuestionIndex]);
  }

  nextQuestion() {
    this.currentQuestionIndex += 1
    return this.currentQuestionIndex < this.questions.length
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length
  }

  getScorePercentage() {
    const percentage = Math.round((this.score / this.numberOfQuestions) * 100)
    return percentage
  }

  saveHighScore() {
    const scores = this.getHighScores()
    const newScore = {
      name: this.playeName,
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString()
    }
    scores.push(newScore)
    scores.sort((a, b) => b.percentage - a.percentage)
    const top10 = scores.slice(0, 10)
    localStorage.setItem("quizHighScores", JSON.stringify(top10))
  }

  getHighScores() {
    try {
      const data = localStorage.getItem("quizHighScores");
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }


  isHighScore() {
    const allScores = this.getHighScores()
    if (allScores.length < 10) {
      return true
    }
    const lowestScore = allScores[allScores.length - 1].percentage
    return this.getScorePercentage() > lowestScore
  }

  endQuiz() {
    const percentage = this.getScorePercentage()
    const isHighScore = this.isHighScore()
    if (isHighScore) {
      this.saveHighScore()
    }
    const scores = this.getHighScores()



    function getMedal(index) {
      if (index === 0) {
        return "gold"
      }
      if (index === 1) {
        return "silver"
      }
      if (index === 2) {
        return "bronze"
      }
      return ""
    }


    const leaderboardHtml = scores.map((s, i) => {
      return `<li class="leaderboard-item ${getMedal(i)}">
             <span class="leaderboard-rank">#${i + 1}</span>
             <span class="leaderboard-name">${s.name}</span>
             <span class="leaderboard-score">${s.percentage}%</span>
           </li>`
    }).join("")


    return `
      <div class="game-card results-card">
      <h2 class="results-title">Quiz Complete!</h2>
      <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
      <p class="results-percentage">${percentage}% Accuracy</p>
      
      ${isHighScore ? `<div class="new-record-badge">
        <i class="fa-solid fa-star"></i> New High Score!
      </div>` : ""}
      
      <div class="leaderboard">
        <h4 class="leaderboard-title">
          <i class="fa-solid fa-trophy"></i> Leaderboard
        </h4>
        <ul class="leaderboard-list">
        ${leaderboardHtml || "<li style='text-align:center;padding:1rem;opacity:0.6'>No scores yet</li>"}
        </ul>
      </div>
      
      <div class="action-buttons">
        <button class="btn-restart" id="playAgainBtn">
          <i class="fa-solid fa-rotate-right"></i> Play Again
        </button>
      </div>
    </div>`;


  }

}