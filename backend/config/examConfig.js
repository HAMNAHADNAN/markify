class ExamConfig {
  static instance;

  constructor() {
    this.defaultDuration = 60;
    this.minDuration = 5;
    this.maxDuration = 300;
    this.allowedYears = ['First', 'Second', 'Third', 'Final'];
    this.allowedSections = ['A', 'B'];
    this.supportedQuestionTypes = ['mcq'];
    this.minMcqOptions = 4;
  }

  static getInstance() {
    if (!ExamConfig.instance) {
      ExamConfig.instance = new ExamConfig();
    }

    return ExamConfig.instance;
  }
}

module.exports = { examConfig: ExamConfig.getInstance() };
