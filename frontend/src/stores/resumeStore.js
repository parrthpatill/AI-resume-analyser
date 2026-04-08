import { create } from 'zustand';
import api from '../services/api';

export const useResumeStore = create((set, get) => ({
  resumes: [],
  currentResume: null,
  scores: [],
  versions: [],
  isLoading: false,

  fetchResumes: async () => {
    set({ isLoading: true });
    try {
      const { data } = await api.get('/resumes');
      set({ resumes: data, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchResume: async (id) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get(`/resumes/${id}`);
      set({ currentResume: data, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  uploadResume: async (file, name) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    const { data } = await api.post('/resumes/upload', formData);
    set((state) => ({ resumes: [data, ...state.resumes] }));
    return data;
  },

  deleteResume: async (id) => {
    await api.delete(`/resumes/${id}`);
    set((state) => ({
      resumes: state.resumes.filter((r) => r.id !== id),
    }));
  },

  fetchVersions: async (id) => {
    const { data } = await api.get(`/resumes/${id}/versions`);
    set({ versions: data });
  },

  uploadVersion: async (id, file, changeNote) => {
    const formData = new FormData();
    formData.append('file', file);
    if (changeNote) formData.append('change_note', changeNote);
    const { data } = await api.post(`/resumes/${id}/versions`, formData);
    set((state) => ({ versions: [data, ...state.versions] }));
    return data;
  },

  runGeneralScore: async (id) => {
    const { data } = await api.post(`/scoring/general/${id}`);
    set((state) => ({ scores: [data, ...state.scores] }));
    return data;
  },

  runJobMatchScore: async (id, jobDescription) => {
    const { data } = await api.post(`/scoring/job-match/${id}`, {
      job_description: jobDescription,
    });
    set((state) => ({ scores: [data, ...state.scores] }));
    return data;
  },

  fetchScoreHistory: async (id) => {
    const { data } = await api.get(`/scoring/history/${id}`);
    set({ scores: data });
  },
}));
