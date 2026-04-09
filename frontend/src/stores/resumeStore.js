import { create } from 'zustand';
import api from '../services/api';

export const useResumeStore = create((set, get) => ({
  resumes: [],
  currentResume: null,
  scores: [],
  versions: [],
  diff: null,
  isDiffLoading: false,
  isUploading: false,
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

  renameResume: async (id, name) => {
    const { data } = await api.patch(`/resumes/${id}`, { name });
    set((state) => ({
      resumes: state.resumes.map((r) => (r.id === id ? { ...r, name: data.name } : r)),
      currentResume: state.currentResume?.id === id
        ? { ...state.currentResume, name: data.name }
        : state.currentResume,
    }));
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
    set({ isUploading: true });
    try {
      const formData = new FormData();
      formData.append('file', file);
      if (changeNote) formData.append('change_note', changeNote);
      const { data } = await api.post(`/resumes/${id}/versions`, formData);
      // Refresh full version list (auto-created v1 may be included)
      await get().fetchVersions(id);
      return data;
    } finally {
      set({ isUploading: false });
    }
  },

  fetchDiff: async (resumeId, fromVersion, toVersion) => {
    set({ isDiffLoading: true, diff: null });
    try {
      const { data } = await api.get(`/resumes/${resumeId}/versions/diff`, {
        params: { from_version: fromVersion, to_version: toVersion },
      });
      set({ diff: data, isDiffLoading: false });
    } catch {
      set({ isDiffLoading: false });
    }
  },

  clearDiff: () => set({ diff: null }),

  runGeneralScore: async (id) => {
    const { data } = await api.post(`/scoring/general/${id}`);
    set((state) => ({ scores: [data, ...state.scores] }));
    return data;
  },

  runVersionScore: async (resumeId, versionId) => {
    const { data } = await api.post(`/scoring/general/${resumeId}?version_id=${versionId}`);
    set((state) => ({ scores: [data, ...state.scores] }));
    // Refresh versions to update score badges
    await get().fetchVersions(resumeId);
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
