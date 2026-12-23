import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { openLive } from './stomp';
import { connectionChanged, floorChanged, fetchFloors, fetchWeather } from '../store/liveSlice';
import { projectChanged } from '../store/projectSlice';

const WEATHER_EVERY = 10 * 60 * 1000;

export const useLiveData = () => {
  const dispatch = useDispatch();

  useEffect(() => openLive({
    topics: {
      '/topic/floors': (change) => dispatch(floorChanged(change)),
      '/topic/projects': (change) => dispatch(projectChanged(change))
    },
    onStatus: (status) => dispatch(connectionChanged(status)),
    onReady: () => dispatch(fetchFloors())
  }), [dispatch]);

  useEffect(() => {
    dispatch(fetchWeather());
    const timer = setInterval(() => { if (!document.hidden) dispatch(fetchWeather()); }, WEATHER_EVERY);
    return () => clearInterval(timer);
  }, [dispatch]);
};
