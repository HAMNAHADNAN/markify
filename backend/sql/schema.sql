CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('student', 'teacher') NOT NULL,
  university VARCHAR(120) NOT NULL,
  department VARCHAR(120) NOT NULL,
  `year` ENUM('First', 'Second', 'Third', 'Final') NULL,
  `section` ENUM('A', 'B') NULL,
  isVerified TINYINT(1) NOT NULL DEFAULT 0
);

ALTER TABLE users
  MODIFY COLUMN `year` ENUM('First', 'Second', 'Third', 'Final') NULL,
  MODIFY COLUMN `section` ENUM('A', 'B') NULL;

CREATE TABLE IF NOT EXISTS exams (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  teacherId CHAR(36) NOT NULL,
  description TEXT NULL,
  university VARCHAR(120) NOT NULL,
  department VARCHAR(120) NOT NULL,
  `year` ENUM('First', 'Second', 'Third', 'Final') NOT NULL,
  `section` ENUM('A', 'B') NOT NULL,
  targetYears VARCHAR(255) NULL,
  targetSections VARCHAR(255) NULL,
  course VARCHAR(120) NOT NULL,
  duration INT NOT NULL DEFAULT 60,
  scheduledFor DATETIME NULL,
  deadline DATETIME NULL,
  totalMarks INT NOT NULL,
  isPublished TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_exam_teacher FOREIGN KEY (teacherId) REFERENCES users(id) ON DELETE CASCADE
);

ALTER TABLE exams
  ADD COLUMN IF NOT EXISTS description TEXT NULL AFTER teacherId,
  ADD COLUMN IF NOT EXISTS targetYears VARCHAR(255) NULL AFTER `section`,
  ADD COLUMN IF NOT EXISTS targetSections VARCHAR(255) NULL AFTER targetYears,
  ADD COLUMN IF NOT EXISTS duration INT NOT NULL DEFAULT 60 AFTER course,
  ADD COLUMN IF NOT EXISTS scheduledFor DATETIME NULL AFTER duration,
  ADD COLUMN IF NOT EXISTS deadline DATETIME NULL AFTER scheduledFor;

CREATE TABLE IF NOT EXISTS questions (
  id CHAR(36) PRIMARY KEY,
  examId CHAR(36) NOT NULL,
  text TEXT NOT NULL,
  option1 VARCHAR(255) NOT NULL,
  option2 VARCHAR(255) NOT NULL,
  option3 VARCHAR(255) NOT NULL,
  option4 VARCHAR(255) NOT NULL,
  correctAnswer INT NOT NULL,
  marks INT NOT NULL,
  CONSTRAINT fk_question_exam FOREIGN KEY (examId) REFERENCES exams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS results (
  id CHAR(36) PRIMARY KEY,
  examId CHAR(36) NOT NULL,
  studentId CHAR(36) NOT NULL,
  score INT NOT NULL,
  percentage INT NOT NULL,
  CONSTRAINT fk_result_exam FOREIGN KEY (examId) REFERENCES exams(id) ON DELETE CASCADE,
  CONSTRAINT fk_result_student FOREIGN KEY (studentId) REFERENCES users(id) ON DELETE CASCADE
);

ALTER TABLE results
  ADD COLUMN IF NOT EXISTS details LONGTEXT NULL AFTER percentage,
  ADD COLUMN IF NOT EXISTS submittedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER details;

CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) PRIMARY KEY,
  userId CHAR(36) NOT NULL,
  type VARCHAR(80) NOT NULL,
  title VARCHAR(180) NOT NULL,
  message TEXT NOT NULL,
  metadata TEXT NULL,
  isRead TINYINT(1) NOT NULL DEFAULT 0,
  createdAt DATETIME NOT NULL,
  INDEX idx_notifications_user_created (userId, createdAt),
  CONSTRAINT fk_notification_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE
);
