import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ideasAPI } from '@/services/api';

interface Idea {
  id: string;
  title: string;
  description: string;
  content: string;
  category: string;
  tags: string[];
  status: string;
  isPremium: boolean;
  coverImage?: string;
  slug: string;
  author: any;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  createdAt: string;
  updatedAt: string;
}

interface IdeasState {
  ideas: Idea[];
  currentIdea: Idea | null;
  loading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const initialState: IdeasState = {
  ideas: [],
  currentIdea: null,
  loading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
  },
};

export const fetchIdeas = createAsyncThunk(
  'ideas/fetchIdeas',
  async (params: any = {}, { rejectWithValue }) => {
    try {
      const response = await ideasAPI.getIdeas(params);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch ideas');
    }
  }
);

export const fetchIdeaBySlug = createAsyncThunk(
  'ideas/fetchIdeaBySlug',
  async (slug: string, { rejectWithValue }) => {
    try {
      const response = await ideasAPI.getIdeaBySlug(slug);
      return response.data.idea;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch idea');
    }
  }
);

export const createIdea = createAsyncThunk(
  'ideas/createIdea',
  async (ideaData: any, { rejectWithValue }) => {
    try {
      const response = await ideasAPI.createIdea(ideaData);
      return response.data.idea;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to create idea');
    }
  }
);

export const updateIdea = createAsyncThunk(
  'ideas/updateIdea',
  async ({ id, data }: { id: string; data: any }, { rejectWithValue }) => {
    try {
      const response = await ideasAPI.updateIdea(id, data);
      return response.data.idea;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to update idea');
    }
  }
);

export const deleteIdea = createAsyncThunk(
  'ideas/deleteIdea',
  async (id: string, { rejectWithValue }) => {
    try {
      await ideasAPI.deleteIdea(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to delete idea');
    }
  }
);

export const likeIdea = createAsyncThunk(
  'ideas/likeIdea',
  async (id: string, { rejectWithValue }) => {
    try {
      const response = await ideasAPI.likeIdea(id);
      return { id, liked: response.data.liked };
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.error || 'Failed to like idea');
    }
  }
);

const ideasSlice = createSlice({
  name: 'ideas',
  initialState,
  reducers: {
    clearCurrentIdea: (state) => {
      state.currentIdea = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    // Fetch Ideas
    builder.addCase(fetchIdeas.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchIdeas.fulfilled, (state, action) => {
      state.loading = false;
      state.ideas = action.payload.ideas;
      state.pagination = action.payload.pagination;
    });
    builder.addCase(fetchIdeas.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // Fetch Idea by Slug
    builder.addCase(fetchIdeaBySlug.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchIdeaBySlug.fulfilled, (state, action) => {
      state.loading = false;
      state.currentIdea = action.payload;
    });
    builder.addCase(fetchIdeaBySlug.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });

    // Create Idea
    builder.addCase(createIdea.fulfilled, (state, action) => {
      state.ideas.unshift(action.payload);
    });

    // Update Idea
    builder.addCase(updateIdea.fulfilled, (state, action) => {
      const index = state.ideas.findIndex((idea) => idea.id === action.payload.id);
      if (index !== -1) {
        state.ideas[index] = action.payload;
      }
      if (state.currentIdea?.id === action.payload.id) {
        state.currentIdea = action.payload;
      }
    });

    // Delete Idea
    builder.addCase(deleteIdea.fulfilled, (state, action) => {
      state.ideas = state.ideas.filter((idea) => idea.id !== action.payload);
    });

    // Like Idea
    builder.addCase(likeIdea.fulfilled, (state, action) => {
      const idea = state.ideas.find((i) => i.id === action.payload.id);
      if (idea) {
        idea.likeCount += action.payload.liked ? 1 : -1;
      }
      if (state.currentIdea?.id === action.payload.id) {
        state.currentIdea.likeCount += action.payload.liked ? 1 : -1;
      }
    });
  },
});

export const { clearCurrentIdea, clearError } = ideasSlice.actions;
export default ideasSlice.reducer;
