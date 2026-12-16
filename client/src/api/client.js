import axiosInstance from './axios';

async function unwrap(promise) {
  const res = await promise;
  const json = res.data;
  if (!json || !json.success) {
    throw new Error((json && json.error) || 'Request failed');
  }
  return json.data;
}

export const api = {
  getHealth: () => unwrap(axiosInstance.get('/health')),

  // Auth
  getMe: () => unwrap(axiosInstance.get('/auth/me')),
  login: (payload) => unwrap(axiosInstance.post('/auth/login', payload)),
  register: (payload) => unwrap(axiosInstance.post('/auth/register', payload)),
  signup: (payload) => unwrap(axiosInstance.post('/auth/register', payload)),
  logout: () => unwrap(axiosInstance.post('/auth/logout')),

  // Personal Plants & Care Logs (protected)
  getPlants: () => unwrap(axiosInstance.get('/plants')),
  createPlant: (payload) => unwrap(axiosInstance.post('/plants', payload)),
  getPlant: (id) => unwrap(axiosInstance.get(`/plants/${id}`)),
  updatePlant: (id, payload) => unwrap(axiosInstance.put(`/plants/${id}`, payload)),
  deletePlant: (id) => unwrap(axiosInstance.delete(`/plants/${id}`)),
  getPlantLogs: (id) => unwrap(axiosInstance.get(`/plants/${id}/logs`)),
  createPlantLog: (id, payload) => unwrap(axiosInstance.post(`/plants/${id}/logs`, payload)),

  // Reminders (protected)
  getReminders: () => unwrap(axiosInstance.get('/reminders')),
  markReminderDone: (id) => unwrap(axiosInstance.patch(`/reminders/${id}/done`)),

  // AI Chat (protected)
  aiChat: (payload) => unwrap(axiosInstance.post('/ai/chat', payload)),
  getAiHistory: (plantId) =>
    unwrap(axiosInstance.get('/ai/history', { params: plantId ? { plantId } : {} })),

  // Leaf Diagnosis, Knowledge Base & Contact
  diagnoseImage: (file, targetCrop = 'auto') => {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('targetCrop', targetCrop || 'auto');
    return unwrap(
      axiosInstance.post('/diagnose', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  getHistory: ({ page = 1, perPage = 15, scope = 'all' } = {}) =>
    unwrap(axiosInstance.get('/history', { params: { page, per_page: perPage, scope } })),
  getStats: ({ scope = 'all' } = {}) =>
    unwrap(axiosInstance.get('/stats', { params: { scope } })),
  getDiagnosisById: (id) => unwrap(axiosInstance.get(`/history/${id}`)),
  deleteDiagnosis: (id) => unwrap(axiosInstance.delete(`/history/${id}`)),
  getSpecies: () => unwrap(axiosInstance.get('/species')),
  getClasses: () => unwrap(axiosInstance.get('/classes')),
  submitContact: (payload) => unwrap(axiosInstance.post('/contact', payload)),

  // Weather Risk, SoilSense AI, Remedies & MSP
  getWeatherRisk: (params = {}) =>
    unwrap(axiosInstance.get('/weather-risk', { params })),
  getSoilZones: () => unwrap(axiosInstance.get('/soilsense/zones')),
  analyzeSoil: (file, agroZone) => {
    const formData = new FormData();
    if (file) formData.append('image', file);
    formData.append('agroZone', agroZone || 'indo-gangetic');
    return unwrap(
      axiosInstance.post('/soilsense/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    );
  },
  getSoilHistory: () => unwrap(axiosInstance.get('/soilsense/history')),
  getRemedies: (params = {}) => unwrap(axiosInstance.get('/remedies', { params })),
  getMspPrices: (params = {}) => unwrap(axiosInstance.get('/msp', { params })),
};
