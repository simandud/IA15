import { createSlice } from '@reduxjs/toolkit';

const ideaSlice = createSlice({
  name: 'idea',
  initialState: {
    ideas: [],
    selectedIdea: null,
    loading: false,
    error: null,
    filters: {
      category: null,
      type: null,
      minPrice: null,
      maxPrice: null,
      sort: 'newest'
    },
    pagination: {
      page: 1,
      limit: 20,
      total: 0,
      pages: 0
    }
  },
  reducers: {
    setIdeas: (state, action) => {
      state.ideas = action.payload;
    },
    setSelectedIdea: (state, action) => {
      state.selectedIdea = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    setPagination: (state, action) => {
      state.pagination = { ...state.pagination, ...action.payload };
    },
    clearFilters: (state) => {
      state.filters = {
        category: null,
        type: null,
        minPrice: null,
        maxPrice: null,
        sort: 'newest'
      };
    }
  }
});

export const {
  setIdeas,
  setSelectedIdea,
  setLoading,
  setError,
  setFilters,
  setPagination,
  clearFilters
} = ideaSlice.actions;

export default ideaSlice.reducer;
