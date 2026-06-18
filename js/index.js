import Quiz from "./quiz.js";
import Question from "./question.js";



const quizOptionsForm = document.getElementById("quizOptions");
const playerNameInput = document.getElementById("playerName");
const categoryInput = document.getElementById("categoryMenu");
const difficultyOptions = document.getElementById("difficultyOptions");
const questionsNumber = document.getElementById("questionsNumber");
const startQuizBtn = document.getElementById("startQuiz");
const questionsContainer = document.getElementById("questionsContainer");


let currentQuiz = null;

// =================  Loading State ===================

function showLoading() {
  questionsContainer.innerHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>`;
}

function hideLoading() {
  const overlay = questionsContainer.querySelector(".loading-overlay");
  if (overlay) {
    overlay.classList.add("hidden")
  }
}

// ================= Error Display ===================


function showError(message) {
  questionsContainer.innerHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message}</p>
      <button class="btn-play retry-btn" id="retryBtn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>`;

  document.getElementById("retryBtn").addEventListener("click", resetToStart);
}

// ==================  Form Validation  ===================


function validateForm() {
  const val = questionsNumber.value;
  if (!val || val.trim() === "") {
    return { isValid: false, error: "Please enter the number of questions." };
  }
  const num = parseInt(val);
  if (num < 1) {
    return { isValid: false, error: "Minimum number of questions is 1." };
  }
  if (num > 50) {
    return { isValid: false, error: "Maximum number of questions is 50." };
  }
  return { isValid: true, error: null };
}

function showFormError(message) {
  const existing = quizOptionsForm.querySelector(".form-error");
  if (existing) existing.remove();

  const errorDiv = document.createElement("div");
  errorDiv.className = "form-error";
  errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;

  startQuizBtn.before(errorDiv);

  setTimeout(() => {
    errorDiv.style.opacity = "0";
    errorDiv.style.transition = "opacity 0.4s";
    setTimeout(() => errorDiv.remove(), 400);
  }, 3000);
}

// ================ Reset to Start =================


function resetToStart() {
  questionsContainer.innerHTML = "";
  quizOptionsForm.reset();
  quizOptionsForm.classList.remove("hidden");
  currentQuiz = null;
}

// ================ Start Quiz ==================


async function startQuiz() {
  const { isValid, error } = validateForm();
  if (!isValid) {
    showFormError(error);
    return;
  }

  const playerName = playerNameInput.value.trim() || "Player";
  const category = categoryInput.value;
  const difficulty = difficultyOptions.value || "easy";
  const numberOfQuestions = parseInt(questionsNumber.value);

  currentQuiz = new Quiz(playerName, category, difficulty, numberOfQuestions);

  quizOptionsForm.classList.add("hidden");
  showLoading();

  try {
    await currentQuiz.getQuestions();
    hideLoading();

    if (!currentQuiz.questions.length) {
      showError("No questions found. Please try different settings.");
      quizOptionsForm.classList.remove("hidden");
      return;
    }

    const question = new Question(currentQuiz, questionsContainer, resetToStart);
    question.displayQuestion();
  } catch (err) {
    hideLoading();
    showError(err.message || "Failed to load questions. Please try again.");
    quizOptionsForm.classList.remove("hidden");
  }
}


startQuizBtn.addEventListener("click", startQuiz);
questionsNumber.addEventListener("keydown", (e) => {
  if (e.key === "Enter") startQuiz();
});




