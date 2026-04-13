const crypto = require('crypto');
const { AppError } = require('../utils/errors');
const { examConfig } = require('../config/examConfig');

class McqQuestionFactory {
  create(question) {
    const options = Array.isArray(question.options) ? question.options.map((option) => String(option || '').trim()) : [];
    if (options.length < examConfig.minMcqOptions) {
      throw new AppError(`MCQ questions must have at least ${examConfig.minMcqOptions} options`, 400);
    }

    return {
      id: question.id || crypto.randomUUID(),
      text: String(question.text || '').trim(),
      options,
      correctAnswer: Number(question.correctAnswer ?? 0),
      marks: Number(question.marks || 1),
    };
  }
}

class QuestionFactory {
  constructor() {
    this.factories = new Map([['mcq', new McqQuestionFactory()]]);
  }

  create(question) {
    const type = String(question.type || 'mcq').toLowerCase();
    const factory = this.factories.get(type);
    if (!factory) {
      throw new AppError(`Unsupported question type: ${type}`, 400);
    }

    return factory.create(question);
  }
}

module.exports = { questionFactory: new QuestionFactory() };
