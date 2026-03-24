import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 10000,
});

export const queueAPI = {
  join: (data) => API.post('/queue/join', data),
  getQueue: (dept) => API.get('/queue', { params: dept ? { department_id: dept } : {} }),
  getStatus: (qn, dept) => API.get('/queue/status', { params: { queue_number: qn, department_id: dept } }),
  getStats: () => API.get('/queue/stats'),
  complete: (id) => API.put(`/queue/complete/${id}`),
  callNext: (dept) => API.post('/queue/next', { department_id: dept }),
  reset: () => API.post('/queue/reset'),
};

export const adminAPI = {
  getDepartments: () => API.get('/admin/departments'),
  getDoctors: () => API.get('/admin/doctors'),
  addDoctor: (data) => API.post('/admin/doctors', data),
  updateDoctorStatus: (id, status) => API.put(`/admin/doctors/${id}/status`, { status }),
  deleteDoctor: (id) => API.delete(`/admin/doctors/${id}`),
  getFullQueue: () => API.get('/admin/queue'),
};

export const qrAPI = {
  generate: (dept) => API.get('/qr/generate', {
    params: { department_id: dept, base_url: window.location.origin }
  }),
};
