import { createSlice } from '@reduxjs/toolkit';

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    activeConversation: null,
    messages: [],
    unreadCount: 0,
    typing: []
  },
  reducers: {
    setConversations: (state, action) => {
      state.conversations = action.payload;
    },
    setActiveConversation: (state, action) => {
      state.activeConversation = action.payload;
    },
    setMessages: (state, action) => {
      state.messages = action.payload;
    },
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    setUnreadCount: (state, action) => {
      state.unreadCount = action.payload;
    },
    addTypingUser: (state, action) => {
      if (!state.typing.includes(action.payload)) {
        state.typing.push(action.payload);
      }
    },
    removeTypingUser: (state, action) => {
      state.typing = state.typing.filter(id => id !== action.payload);
    }
  }
});

export const {
  setConversations,
  setActiveConversation,
  setMessages,
  addMessage,
  setUnreadCount,
  addTypingUser,
  removeTypingUser
} = chatSlice.actions;

export default chatSlice.reducer;
