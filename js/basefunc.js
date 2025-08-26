/**
 * 90-Day Bachata Challenge Calendar Application
 * Simplified version with sequential date calculation
 */

class BachataCalendar {
  constructor() {
    this.challengeData = null;
    this.currentDate = new Date();
    this.currentViewDate = new Date();
    this.selectedDay = null;
    this.completedDays = new Set();

    // Challenge starts on Tuesday, August 26, 2025
    this.challengeStartDate = new Date(2025, 7, 26); // Month is 0-indexed

    // Russian month names
    this.monthNames = [
      "Январь",
      "Февраль",
      "Март",
      "Апрель",
      "Май",
      "Июнь",
      "Июль",
      "Август",
      "Сентябрь",
      "Октябрь",
      "Ноябрь",
      "Декабрь",
    ];

    this.init();
  }

  async init() {
    try {
      await this.loadChallengeData();
      this.loadCompletedDays();
      this.setupEventListeners();
      this.currentViewDate = new Date(this.challengeStartDate);
      this.generateCalendar();
      this.updateProgress();
      this.setupMilestones();
      this.updateStats();
    } catch (error) {
      console.error("Failed to initialize calendar:", error);
      this.showError("Ошибка загрузки данных календаря");
    }
  }

  async loadChallengeData() {
    try {
      const response = await fetch("data/data.json");
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      this.challengeData = await response.json();
    } catch (error) {
      console.error("Error loading challenge data:", error);
      throw error;
    }
  }

  // Calculate date for any challenge day (1-92)
  getDateForChallengeDay(challengeDay) {
    const date = new Date(this.challengeStartDate);
    date.setDate(date.getDate() + (challengeDay - 1));
    return date;
  }

  // Get challenge day for a specific date
  getChallengeDay(date) {
    const daysDiff = Math.floor(
      (date - this.challengeStartDate) / (1000 * 60 * 60 * 24)
    );
    if (daysDiff >= 0 && daysDiff < 92) {
      return daysDiff + 1;
    }
    return null;
  }

  // Get challenge data for a specific day number
  getChallengeDataForDay(challengeDay) {
    return this.challengeData.days.find(
      (day) => day.challengeDay === challengeDay
    );
  }

  loadCompletedDays() {
    const saved = localStorage.getItem("bachata-completed-days");
    if (saved) {
      this.completedDays = new Set(JSON.parse(saved));
    }
  }

  saveCompletedDays() {
    localStorage.setItem(
      "bachata-completed-days",
      JSON.stringify([...this.completedDays])
    );
  }

  setupEventListeners() {
    // Calendar navigation
    document
      .getElementById("prev-month")
      .addEventListener("click", () => this.previousMonth());
    document
      .getElementById("next-month")
      .addEventListener("click", () => this.nextMonth());

    // Phase navigation
    document.querySelectorAll(".phase-btn").forEach((btn) => {
      btn.addEventListener("click", (e) =>
        this.switchPhase(parseInt(e.currentTarget.dataset.phase))
      );
    });

    // Modal controls
    document.getElementById("modal-overlay").addEventListener("click", (e) => {
      if (e.target === e.currentTarget) this.closeModal();
    });
    document
      .getElementById("modal-close")
      .addEventListener("click", () => this.closeModal());
    document
      .getElementById("complete-day")
      .addEventListener("click", () => this.toggleDayCompletion());
    document
      .getElementById("prev-day")
      .addEventListener("click", () => this.navigateDay(-1));
    document
      .getElementById("next-day")
      .addEventListener("click", () => this.navigateDay(1));

    // Milestones sidebar
    document
      .getElementById("milestones-toggle")
      .addEventListener("click", () => this.toggleMilestones());

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.closeModal();

      if (
        document.getElementById("modal-overlay").classList.contains("active")
      ) {
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.navigateDay(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this.navigateDay(1);
        } else if (e.key === " ") {
          e.preventDefault();
          this.toggleDayCompletion();
        }
      }
    });
  }

  generateCalendar() {
    const grid = document.getElementById("calendar-grid");
    const monthHeader = document.getElementById("current-month");

    grid.innerHTML = "";
    monthHeader.textContent = `${
      this.monthNames[this.currentViewDate.getMonth()]
    } ${this.currentViewDate.getFullYear()}`;

    const firstDay = new Date(
      this.currentViewDate.getFullYear(),
      this.currentViewDate.getMonth(),
      1
    );
    const lastDay = new Date(
      this.currentViewDate.getFullYear(),
      this.currentViewDate.getMonth() + 1,
      0
    );

    // Adjust for Monday start
    const startDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

    // Previous month padding
    const prevMonth = new Date(
      this.currentViewDate.getFullYear(),
      this.currentViewDate.getMonth(),
      0
    );
    for (let i = startDay - 1; i >= 0; i--) {
      const dayElement = this.createDayElement(
        new Date(
          prevMonth.getFullYear(),
          prevMonth.getMonth(),
          prevMonth.getDate() - i
        ),
        true
      );
      grid.appendChild(dayElement);
    }

    // Current month days
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const dayDate = new Date(
        this.currentViewDate.getFullYear(),
        this.currentViewDate.getMonth(),
        day
      );
      const dayElement = this.createDayElement(dayDate, false);
      grid.appendChild(dayElement);
    }

    // Next month padding
    const totalCells = grid.children.length;
    const remainingCells = 42 - totalCells;
    const nextMonth = new Date(
      this.currentViewDate.getFullYear(),
      this.currentViewDate.getMonth() + 1,
      1
    );

    for (let day = 1; day <= remainingCells; day++) {
      const dayElement = this.createDayElement(
        new Date(nextMonth.getFullYear(), nextMonth.getMonth(), day),
        true
      );
      grid.appendChild(dayElement);
    }
  }

  createDayElement(date, isOtherMonth) {
    const dayElement = document.createElement("div");
    dayElement.className = "calendar-day";

    if (isOtherMonth) {
      dayElement.classList.add("other-month");
    }

    const dayNumber = document.createElement("div");
    dayNumber.className = "day-number";
    dayNumber.textContent = date.getDate();
    dayElement.appendChild(dayNumber);

    // Check if this date is part of the challenge
    const challengeDay = this.getChallengeDay(date);
    if (challengeDay && !isOtherMonth) {
      const challengeData = this.getChallengeDataForDay(challengeDay);

      if (challengeData) {
        dayElement.classList.add("challenge-day");
        dayElement.dataset.challengeDay = challengeDay;

        const challengeDayNumber = document.createElement("div");
        challengeDayNumber.className = "challenge-day-number";
        challengeDayNumber.textContent = `Day ${challengeDay}`;
        dayElement.appendChild(challengeDayNumber);

        // Check for milestones
        if (this.challengeData.milestones[challengeDay]) {
          dayElement.classList.add("milestone");
        }

        // Check for completion
        if (this.completedDays.has(challengeDay)) {
          dayElement.classList.add("completed");
        }

        // Add priority indicator
        const priority = challengeData.priority || "medium";
        if (priority === "critical" || priority === "high") {
          const indicator = document.createElement("div");
          indicator.className = "day-indicator";
          dayElement.appendChild(indicator);
        }

        // Add click event
        dayElement.addEventListener("click", () =>
          this.showDayDetails(challengeDay)
        );
      }
    }

    // Highlight today
    if (this.isToday(date) && !isOtherMonth) {
      dayElement.classList.add("today");
    }

    return dayElement;
  }

  isToday(date) {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  }

  showDayDetails(challengeDay) {
    const challengeData = this.getChallengeDataForDay(challengeDay);
    if (!challengeData) return;

    this.selectedDay = challengeDay;

    const modal = document.getElementById("modal-overlay");
    const title = document.getElementById("modal-title");
    const phase = document.getElementById("modal-phase");
    const week = document.getElementById("modal-week");
    const priority = document.getElementById("modal-priority");
    const focus = document.getElementById("modal-focus");
    const tasks = document.getElementById("modal-tasks");
    const completeBtn = document.getElementById("complete-day");

    // Calculate actual date for this challenge day
    const actualDate = this.getDateForChallengeDay(challengeDay);
    const dateStr = actualDate.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
    });

    title.textContent = `День ${challengeDay} • ${dateStr}`;
    phase.textContent = `Phase ${challengeData.phase}`;
    week.textContent = `Week ${challengeData.week}`;

    // Priority badge
    priority.textContent = challengeData.priority;
    priority.className = `badge priority-badge ${challengeData.priority}`;

    focus.textContent = challengeData.focus;

    // Tasks
    tasks.innerHTML = "";
    challengeData.tasks.forEach((task) => {
      const li = document.createElement("li");
      li.textContent = task;
      tasks.appendChild(li);
    });

    // Complete button
    const isCompleted = this.completedDays.has(challengeDay);
    completeBtn.textContent = isCompleted
      ? "Отметить как невыполнено"
      : "Отметить как выполнено";
    completeBtn.className = isCompleted
      ? "action-btn complete-btn completed"
      : "action-btn complete-btn";

    modal.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  closeModal() {
    const modal = document.getElementById("modal-overlay");
    modal.classList.remove("active");
    document.body.style.overflow = "";
    this.selectedDay = null;
  }

  toggleDayCompletion() {
    if (!this.selectedDay) return;

    if (this.completedDays.has(this.selectedDay)) {
      this.completedDays.delete(this.selectedDay);
    } else {
      this.completedDays.add(this.selectedDay);
    }

    this.saveCompletedDays();
    this.generateCalendar();
    this.updateProgress();
    this.updateStats();

    // Update button text
    const completeBtn = document.getElementById("complete-day");
    const isCompleted = this.completedDays.has(this.selectedDay);
    completeBtn.textContent = isCompleted
      ? "Отметить как невыполнено"
      : "Отметить как выполнено";
    completeBtn.className = isCompleted
      ? "action-btn complete-btn completed"
      : "action-btn complete-btn";
  }

  navigateDay(direction) {
    if (!this.selectedDay) return;

    const newDay = this.selectedDay + direction;

    if (newDay >= 1 && newDay <= 92) {
      const newDate = this.getDateForChallengeDay(newDay);

      // Update view date to show the correct month
      if (
        newDate.getMonth() !== this.currentViewDate.getMonth() ||
        newDate.getFullYear() !== this.currentViewDate.getFullYear()
      ) {
        this.currentViewDate = new Date(newDate);
        this.generateCalendar();
      }

      this.showDayDetails(newDay);
    }
  }

  previousMonth() {
    this.currentViewDate.setMonth(this.currentViewDate.getMonth() - 1);
    this.generateCalendar();
  }

  nextMonth() {
    this.currentViewDate.setMonth(this.currentViewDate.getMonth() + 1);
    this.generateCalendar();
  }

  switchPhase(phase) {
    // Update active phase button
    document
      .querySelectorAll(".phase-btn")
      .forEach((btn) => btn.classList.remove("active"));
    document.querySelector(`[data-phase="${phase}"]`).classList.add("active");

    // Navigate to first day of selected phase
    const phaseData = this.challengeData.phases[phase];
    if (phaseData) {
      const firstDayOfPhase = phaseData.days[0]; // Get first day number of phase
      const phaseDate = this.getDateForChallengeDay(firstDayOfPhase);
      this.currentViewDate = new Date(phaseDate);
      this.generateCalendar();

      // Update week info
      const weekData = this.challengeData.weeks[Math.ceil(firstDayOfPhase / 7)];
      if (weekData) {
        const weekInfo = document.getElementById("week-info");
        weekInfo.innerHTML = `
                    <h3 class="week-title">${weekData.name}</h3>
                    <p class="week-description">Phase ${phase} • Days ${phaseData.days[0]}-${phaseData.days[1]} of challenge</p>
                `;
      }
    }
  }

  updateProgress() {
    const totalDays = 92;
    const completedCount = this.completedDays.size;
    const percentage = Math.round((completedCount / totalDays) * 100);

    // Calculate current day based on today's date
    const today = new Date();
    const daysDiff =
      Math.floor((today - this.challengeStartDate) / (1000 * 60 * 60 * 24)) + 1;
    const currentDay = Math.max(1, Math.min(daysDiff, 92));

    document.getElementById("current-day").textContent = currentDay;
    document.getElementById("progress-percentage").textContent = percentage;
    document.getElementById("progress-fill").style.width = `${percentage}%`;
  }

  setupMilestones() {
    const milestonesList = document.getElementById("milestones-list");
    milestonesList.innerHTML = "";

    Object.entries(this.challengeData.milestones).forEach(
      ([day, milestone]) => {
        const item = document.createElement("div");
        item.className = "milestone-item";

        const isCompleted = this.completedDays.has(parseInt(day));
        if (isCompleted) {
          item.style.opacity = "0.7";
          item.style.borderLeftColor = "var(--success-color)";
        }

        item.innerHTML = `
                <div class="milestone-day">День ${day}</div>
                <div class="milestone-title">${milestone.title}</div>
                <div class="milestone-desc">${milestone.description || ""}</div>
            `;

        item.addEventListener("click", () => {
          const milestoneDate = this.getDateForChallengeDay(parseInt(day));
          this.currentViewDate = new Date(milestoneDate);
          this.generateCalendar();
          this.showDayDetails(parseInt(day));
          this.toggleMilestones();
        });

        milestonesList.appendChild(item);
      }
    );
  }

  toggleMilestones() {
    const sidebar = document.getElementById("milestones-sidebar");
    sidebar.classList.toggle("open");
  }

  updateStats() {
    const completedCount = this.completedDays.size;
    const milestonesReached = Object.keys(this.challengeData.milestones).filter(
      (day) => this.completedDays.has(parseInt(day))
    ).length;

    // Calculate current week and phase
    const today = new Date();
    const daysDiff =
      Math.floor((today - this.challengeStartDate) / (1000 * 60 * 60 * 24)) + 1;
    const currentDay = Math.max(1, Math.min(daysDiff, 92));
    const currentWeek = Math.ceil(currentDay / 7);

    let currentPhase = 1;
    if (currentDay > 31) currentPhase = 2;
    if (currentDay > 61) currentPhase = 3;

    document.getElementById("days-completed").textContent = completedCount;
    document.getElementById("current-phase").textContent = currentPhase;
    document.getElementById("current-week").textContent = Math.min(
      currentWeek,
      13
    );
    document.getElementById("milestones-reached").textContent =
      milestonesReached;
  }

  showError(message) {
    const errorDiv = document.createElement("div");
    errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--danger-color);
            color: white;
            padding: var(--space-md) var(--space-lg);
            border-radius: var(--radius-md);
            z-index: 9999;
            box-shadow: var(--shadow-lg);
        `;
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);

    setTimeout(() => {
      if (document.body.contains(errorDiv)) {
        document.body.removeChild(errorDiv);
      }
    }, 5000);
  }
}

// Initialize application when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.bachataCalendar = new BachataCalendar();
});
