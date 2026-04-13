function getAcademicMeta() {
  return {
    universities: ['NUST', 'FAST', 'COMSATS', 'LUMS', 'UET', 'Punjab University', 'NED University'],
    departments: [
      'Computer Science',
      'Software Engineering',
      'Electrical Engineering',
      'Mechanical Engineering',
      'Civil Engineering',
      'Business Administration',
    ],
    years: ['First', 'Second', 'Third', 'Final'],
    sections: ['A', 'B'],
  };
}

module.exports = { getAcademicMeta };
