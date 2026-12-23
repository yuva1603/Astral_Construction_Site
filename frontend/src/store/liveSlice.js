import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { API_URL } from '../lib/api';

const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=12.86&longitude=80.25&current=temperature_2m,wind_speed_10m,wind_direction_10m,cloud_cover,precipitation&timezone=Asia%2FKolkata';
const RATES_URL = 'https://api.frankfurter.dev/v1';

const failure = (err, fallback) => err.response?.data?.message || fallback;

export const fetchWeather = createAsyncThunk('live/weather', async () => {
  const { current } = (await axios.get(WEATHER_URL, { timeout: 15000 })).data;
  return {
    temperature: current.temperature_2m, wind: current.wind_speed_10m, windFrom: current.wind_direction_10m, cloud: current.cloud_cover, rain: current.precipitation
  };
});

// Daily USD to INR reference rates for the last year
export const fetchRates = createAsyncThunk('live/rates', async () => {
  const from = new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10);
  const { data } = await axios.get(`${RATES_URL}/${from}..?base=USD&symbols=INR`, { timeout: 15000 });
  return Object.entries(data.rates).map(([date, { INR }]) => ({ date, inr: INR }));
}, { condition: (_, { getState }) => !['loading', 'ready'].includes(getState().live.ratesStatus) });

export const fetchFloors = createAsyncThunk('live/floors', async () => (await axios.get(`${API_URL}/floors`)).data.holds);

export const holdFloor = createAsyncThunk('live/hold', async (floor, { rejectWithValue }) => {
  try { return (await axios.post(`${API_URL}/floors/${floor}/hold`)).data; } catch (err) { return rejectWithValue(failure(err, 'The live server did not answer. Try again in a minute.')); }
});

export const releaseFloor = createAsyncThunk('live/release', async (floor, { getState, rejectWithValue }) => {
  try { await axios.delete(`${API_URL}/floors/${floor}/hold`, { data: { token: getState().live.mine[floor] } }); return floor; } catch (err) { return rejectWithValue(failure(err, 'Could not release this floor.')); }
});

const liveSlice = createSlice({
  name: 'live',
  initialState: {
    connection: 'connecting', // connecting, live or offline
    holds: {}, // floor -> time the hold ends
    mine: {}, // floor -> secret needed to release it
    weather: null,
    rates: [],
    ratesStatus: 'idle'
  },
  reducers: {
    connectionChanged: (state, action) => { state.connection = action.payload; },
    floorChanged: (state, { payload: { floor, until } }) => {
      if (until) state.holds[floor] = until;
      else { delete state.holds[floor]; delete state.mine[floor]; }
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWeather.fulfilled, (state, action) => { state.weather = action.payload; })
      .addCase(fetchRates.pending, (state) => { state.ratesStatus = 'loading'; })
      .addCase(fetchRates.fulfilled, (state, action) => { state.rates = action.payload; state.ratesStatus = 'ready'; })
      .addCase(fetchRates.rejected, (state) => { state.ratesStatus = 'failed'; })
      .addCase(fetchFloors.fulfilled, (state, action) => { state.holds = Object.fromEntries(action.payload.map((h) => [h.floor, h.until])); })
      .addCase(holdFloor.fulfilled, (state, { payload }) => { state.holds[payload.floor] = payload.until; state.mine[payload.floor] = payload.token; })
      .addCase(releaseFloor.fulfilled, (state, { payload }) => { delete state.holds[payload]; delete state.mine[payload]; });
  }
});

export const { connectionChanged, floorChanged } = liveSlice.actions;
export default liveSlice.reducer;
