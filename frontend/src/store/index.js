import { configureStore } from '@reduxjs/toolkit';
import projectReducer from './projectSlice';
import enquiryReducer from './enquirySlice';

export const store = configureStore({
  reducer: {
    projects: projectReducer,
    enquiry: enquiryReducer
  }
});
export default store;
