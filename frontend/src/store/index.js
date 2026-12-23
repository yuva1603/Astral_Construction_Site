import { configureStore } from '@reduxjs/toolkit';
import projectReducer from './projectSlice';
import enquiryReducer from './enquirySlice';
import liveReducer from './liveSlice';

export const store = configureStore({
  reducer: {
    projects: projectReducer,
    enquiry: enquiryReducer,
    live: liveReducer
  }
});
export default store;
