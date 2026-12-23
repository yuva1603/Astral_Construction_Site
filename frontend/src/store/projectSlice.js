import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { API_URL } from '../lib/api';

export const fetchProjects = createAsyncThunk(
  'projects/fetchProjects',
  async (filters = {}, { rejectWithValue }) => {
    try {
      const { type, status } = filters;
      let queryParams = [];
      if (type && type !== 'all') queryParams.push(`type=${type}`);
      if (status && status !== 'all') queryParams.push(`status=${status}`);
      
      const queryString = queryParams.length ? `?${queryParams.join('&')}` : '';
      const response = await axios.get(`${API_URL}/projects${queryString}`);
      return response.data;
    } catch (err) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch projects');
    }
  }
);

export const fetchProjectBySlug = createAsyncThunk(
  'projects/fetchProjectBySlug',
  async (slug, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API_URL}/projects/${slug}`);
      return response.data;
    } catch (err) {
      return rejectWithValue({ notFound: err.response?.status === 404 });
    }
  }
);

const projectSlice = createSlice({
  name: 'projects',
  initialState: {
    items: [],
    loaded: false,
    requestId: null, // newest list request, so a slow old reply can't replace it
    selectedProject: null,
    loading: false,
    selectedLoading: false,
    error: null,
    selectedError: null
  },
  reducers: {
    // Pushed by the server when an admin adds, edits or deletes a project
    projectChanged: (state, { payload }) => {
      if (payload.type === 'deleted') {
        state.items = state.items.filter((p) => p._id !== payload.id);
        return;
      }
      const at = state.items.findIndex((p) => p._id === payload.project._id);
      if (at >= 0) state.items[at] = payload.project;
      else if (state.loaded) state.items.unshift(payload.project);
      if (state.selectedProject?._id === payload.project._id) state.selectedProject = payload.project;
    },
    clearSelectedProject: (state) => {
      state.selectedProject = null;
      state.selectedError = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch all projects
      .addCase(fetchProjects.pending, (state, action) => {
        state.requestId = action.meta.requestId;
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProjects.fulfilled, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.loaded = true;
        state.items = action.payload;
      })
      .addCase(fetchProjects.rejected, (state, action) => {
        if (state.requestId !== action.meta.requestId) return;
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch single project by slug
      .addCase(fetchProjectBySlug.pending, (state) => {
        state.selectedLoading = true;
        state.selectedError = null;
      })
      .addCase(fetchProjectBySlug.fulfilled, (state, action) => {
        state.selectedLoading = false;
        state.selectedProject = action.payload;
      })
      .addCase(fetchProjectBySlug.rejected, (state, action) => {
        state.selectedLoading = false;
        state.selectedError = action.payload;
      });
  }
});

export const { clearSelectedProject, projectChanged } = projectSlice.actions;
export default projectSlice.reducer;
