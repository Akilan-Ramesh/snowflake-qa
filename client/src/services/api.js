const API_BASE = '/api';

const getHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
};

export const api = {
  // Auth
  async login(username, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    return res.json();
  },

  async register(username, email, password) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password })
    });
    return res.json();
  },

  async verifyEmail(email, code) {
    const res = await fetch(`${API_BASE}/auth/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code })
    });
    return res.json();
  },

  async resendVerification(email) {
    const res = await fetch(`${API_BASE}/auth/resend-verification`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return res.json();
  },

  async getMe() {
    const res = await fetch(`${API_BASE}/auth/me`, { headers: getHeaders() });
    return res.json();
  },

  // Quiz (User)
  async getCategories() {
    const res = await fetch(`${API_BASE}/quiz/categories`);
    return res.json();
  },

  async getQuizQuestions(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/quiz/questions${query ? '?' + query : ''}`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async checkAnswer(questionId, selectedOptionIds) {
    const res = await fetch(`${API_BASE}/quiz/check-answer`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ questionId, selectedOptionIds })
    });
    return res.json();
  },

  async submitQuiz(answers) {
    const res = await fetch(`${API_BASE}/quiz/submit`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ answers })
    });
    return res.json();
  },

  async getQuizHistory() {
    const res = await fetch(`${API_BASE}/quiz/history`, { headers: getHeaders() });
    return res.json();
  },

  async getQuizStats() {
    const res = await fetch(`${API_BASE}/quiz/stats`, { headers: getHeaders() });
    return res.json();
  },

  // Tags
  async getTags() {
    const res = await fetch(`${API_BASE}/tags`, { headers: getHeaders() });
    return res.json();
  },

  async createTag(name, color) {
    const res = await fetch(`${API_BASE}/tags`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ name, color })
    });
    return res.json();
  },

  async updateTag(id, name, color) {
    const res = await fetch(`${API_BASE}/tags/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify({ name, color })
    });
    return res.json();
  },

  async deleteTag(id) {
    const res = await fetch(`${API_BASE}/tags/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.json();
  },

  async getQuestionTags(questionId) {
    const res = await fetch(`${API_BASE}/tags/question/${questionId}`, { headers: getHeaders() });
    return res.json();
  },

  async addTagToQuestion(questionId, tagId) {
    const res = await fetch(`${API_BASE}/tags/question/${questionId}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ tagId })
    });
    return res.json();
  },

  async removeTagFromQuestion(questionId, tagId) {
    const res = await fetch(`${API_BASE}/tags/question/${questionId}/${tagId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.json();
  },

  async getQuestionsByTag(tagId) {
    const res = await fetch(`${API_BASE}/tags/${tagId}/questions`, { headers: getHeaders() });
    return res.json();
  },

  // Admin
  async getAdminStats() {
    const res = await fetch(`${API_BASE}/admin/stats`, { headers: getHeaders() });
    return res.json();
  },

  async getAdminQuestions(params = {}) {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/admin/questions${query ? '?' + query : ''}`, {
      headers: getHeaders()
    });
    return res.json();
  },

  async createQuestion(data) {
    const res = await fetch(`${API_BASE}/admin/questions`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async updateQuestion(id, data) {
    const res = await fetch(`${API_BASE}/admin/questions/${id}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  async deleteQuestion(id) {
    const res = await fetch(`${API_BASE}/admin/questions/${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.json();
  },

  async getAdminUsers() {
    const res = await fetch(`${API_BASE}/admin/users`, { headers: getHeaders() });
    return res.json();
  },

  async getCategoryStats() {
    const res = await fetch(`${API_BASE}/admin/categories/stats`, { headers: getHeaders() });
    return res.json();
  },

  async deleteCategory(name) {
    const res = await fetch(`${API_BASE}/admin/categories/${encodeURIComponent(name)}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
    return res.json();
  }
};
