import { configureStore } from '@reduxjs/toolkit';
import { persistStore, persistReducer } from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import authReducer from './slices/authSlice';
import ideaReducer from './slices/ideaSlice';
import uiReducer from './slices/uiSlice';
import chatReducer from './slices/chatSlice';
import notificationReducer from './slices/notificationSlice';

const authPersistConfig = {
  key: 'auth',
  storage,
  whitelist: ['token', 'user']
};

export const store = configureStore({
  reducer: {
    auth: persistReducer(authPersistConfig, authReducer),
    idea: ideaReducer,
    ui: uiReducer,
    chat: chatReducer,
    notification: notificationReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE']
      }
    })
});

export const persistor = persistStore(store);
