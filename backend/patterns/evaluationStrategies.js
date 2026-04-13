class McqEvaluationStrategy {
  evaluate(question, answer) {
    return Number(answer) === question.correct_answer ? question.marks : 0;
  }
}

class EssayEvaluationStrategy {
  evaluate() {
    return 0;
  }
}

class EvaluationStrategyRegistry {
  constructor() {
    this.strategies = new Map();
    this.strategies.set('mcq', new McqEvaluationStrategy());
    this.strategies.set('essay', new EssayEvaluationStrategy());
  }

  get(questionType) {
    return this.strategies.get(questionType);
  }
}

module.exports = { evaluationStrategyRegistry: new EvaluationStrategyRegistry() };
