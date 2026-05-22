import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import { BaseUrl, Screens } from '../../utils'; // Assuming you use this for the base URL
import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage'; // For storing tokens
import {
  clearPendingEmailConfirmation,
  setPendingEmailConfirmation,
} from '../../utils/notifications';

// Types
interface User {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
  token?: string;
}

interface UserState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
}

// API base URL
const API_URL = BaseUrl + 'users';

const saveTokenToStorage = async (data: { token: string, user: User }, type: string = '') => {
  try {
    await AsyncStorage.setItem('userToken', data.token);
    await AsyncStorage.setItem('policyAgreed', 'true');
    const userWithType = {
      ...data.user,
      type: type == 'social' ? 'social' : 'local', // or 'email', or any value you want
    };
    await AsyncStorage.setItem('user', JSON.stringify(userWithType));


  } catch (error) {
    console.error('Error saving token:', error);
  }
};

const getTokenFromStorage = async () => {
  try {
    const token = await AsyncStorage.getItem('userToken');
    return token;
  } catch (error) {
    console.error('Error retrieving token:', error);
    return null;
  }
};

const removeTokenFromStorage = async () => {
  try {
    await AsyncStorage.removeItem('userToken');
    await AsyncStorage.removeItem('user');
  } catch (error) {
    console.error('Error removing token:', error);
  }
};
// SignUp Thunk
interface User {
  id: string;
  firstname: string;
  lastname: string;
  email: string;
  token?: string;
}

interface userData extends Omit<User, 'id'> {
  navigation: any;
  setLoader: (value: boolean) => void;
  setShowMessage: (value: boolean) => void;
  setMessage: (value: String) => void;
  type?: string;
}

interface LoginData extends Omit<User, 'username' | 'id'> {
  navigation: any;
  setLoader: (value: boolean) => void;
  setShowMessage: (value: boolean) => void;
  setMessage: (value: String) => void;
  type?: string;
}

interface EmailConfirmationRequestData {
  email: string;
  setLoader: (value: boolean) => void;
  setShowMessage: (value: boolean) => void;
  setMessage: (value: String) => void;
}

interface EmailConfirmationData extends EmailConfirmationRequestData {
  emailKey: string;
  navigation: any;
}

const tryPostToAnyEndpoint = async (paths: string[], payload: any) => {
  let lastError: any = null;
  for (const path of paths) {
    try {
      return await axios.post(`${API_URL}/${path}`, payload);
    } catch (error: any) {
      lastError = error;
      if (error?.response?.status && ![404, 405].includes(error.response.status)) {
        throw error;
      }
    }
  }
  throw lastError || new Error('No matching endpoint found');
};

export const requestEmailConfirmationKey = createAsyncThunk<void, EmailConfirmationRequestData>(
  'user/requestEmailConfirmationKey',
  async ({ email, setLoader, setShowMessage, setMessage }, { rejectWithValue }) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await tryPostToAnyEndpoint(
        ['requestEmailConfirmationKey', 'requestEmailKey', 'sendEmailVerificationCode', 'sendVerificationCode'],
        { email: normalizedEmail },
      );
      await setPendingEmailConfirmation(normalizedEmail);
      setLoader(false);
      setShowMessage(true);
      setMessage('1:Email confirmation key sent. Please check your inbox.');
    } catch (error: any) {
      setLoader(false);
      setShowMessage(true);
      const errorMessage = error.response?.data?.message || 'Unable to send email confirmation key.';
      setMessage('2:' + errorMessage);
      return rejectWithValue(errorMessage);
    }
  },
);

export const confirmEmailWithKey = createAsyncThunk<void, EmailConfirmationData>(
  'user/confirmEmailWithKey',
  async ({ email, emailKey, setLoader, setShowMessage, setMessage, navigation }, { rejectWithValue }) => {
    try {
      const normalizedEmail = email.trim().toLowerCase();
      await tryPostToAnyEndpoint(
        ['confirmEmail', 'confirmEmailKey', 'verifyEmail', 'verifyEmailKey'],
        { email: normalizedEmail, emailKey },
      );
      await clearPendingEmailConfirmation(normalizedEmail);
      setLoader(false);
      setShowMessage(true);
      setMessage('1:Email confirmed successfully. Please log in.');
      setTimeout(() => {
        navigation.navigate(Screens.Login);
      }, 1200);
    } catch (error: any) {
      setLoader(false);
      setShowMessage(true);
      const errorMessage = error.response?.data?.message || 'Email confirmation failed.';
      setMessage('2:' + errorMessage);
      return rejectWithValue(errorMessage);
    }
  },
);

export const signUp = createAsyncThunk<void, userData>(
  'user/signUp',
  async (userData, { rejectWithValue }) => {
    const { navigation, setLoader, setShowMessage,
      setMessage, ...userDetails } = userData;
    let config = {
      method: 'post',
      maxBodyLength: Infinity,
      url: `${BaseUrl}users/register`,
      headers: {
        'Content-Type': 'application/json',
      },
      data: userDetails,
    };
    try {
      setLoader(true);
      const response = await axios(config);
      if (!response.data || !response.data.token) {
        throw new Error('Invalid response from server');
      }
      if (userDetails?.type === 'social') {
        await saveTokenToStorage(response.data, userDetails?.type);
        navigation.navigate(Screens.Video, { targetScreen: Screens.Home });
      }
      else {
        await tryPostToAnyEndpoint(
          ['requestEmailConfirmationKey', 'requestEmailKey', 'sendEmailVerificationCode', 'sendVerificationCode'],
          { email: userDetails.email },
        );
        await setPendingEmailConfirmation(userDetails.email);
        setLoader(false);
        setShowMessage(true);
        setMessage('1:Sign up successful. Enter the email key to confirm your email.');
        setTimeout(() => {
          navigation.navigate(Screens.EmailConfirmation, { email: userDetails.email });
        }, 1200);
      }
      setLoader(false);
      return response.data;
    } catch (error: any) {

      setLoader(false);
      if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
        setShowMessage(true);
        setMessage('2:Network error. Please check your internet connection.');
        return rejectWithValue('Network error');
      }

      setShowMessage(true)
      const errorMessage = error.response?.data?.message || 'Sign Up Failed. Please try again.';
      setMessage('3:' + errorMessage + '!')
      return rejectWithValue(errorMessage);
    }
  }
);



export const login = createAsyncThunk<void, LoginData>(
  'user/login',
  async (loginData, { rejectWithValue }) => {
    const { navigation, setLoader, setShowMessage,
      setMessage, ...userDetails } = loginData;
    try {
      setLoader(true);

      const response = await axios.post(`${API_URL}/login`, userDetails);

      await saveTokenToStorage(response.data, userDetails.type);
      navigation.navigate(Screens.Video, { targetScreen: Screens.Home });
      setLoader(false);
      return response.data;
    } catch (error: any) {
      setLoader(false);
      // Alert.alert(JSON.stringify(error))
      if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
        setShowMessage(true);
        setMessage('2:Network error. Please check your internet connection.');
        return rejectWithValue('Network error');
      }

      if (error.response) {
        const errorMessage = error.response.data.message || 'Login failed';
        setShowMessage(true)
        setMessage('2:' + errorMessage)
        return rejectWithValue(error.response.data);
      } else {
        const genericError = 'Please try again.';
        setShowMessage(true)
        setMessage('2:' + genericError)
        // Alert.alert('Login Failed', genericError);
        return rejectWithValue(genericError);
      }
    }
  }
);

export const loadTokenFromStorage = createAsyncThunk(
  'user/loadToken',
  async (_, { dispatch, rejectWithValue }) => {

    try {
      const token = await getTokenFromStorage();
      if (token) {
        dispatch(setToken(token));
        return token;
      } else {
        return rejectWithValue('No token found');
      }
    } catch (error) {
      console.error('Error loading token from AsyncStorage:', error);
      return rejectWithValue('Failed to load token');
    }
  }
);
export const requestPasswordReset = createAsyncThunk<void, string>(
  'user/requestPasswordReset',
  async (email, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/requestReset`, { email });
      Alert.alert('Password Reset', 'A reset key has been sent to your email.');
    } catch (error: any) {
      if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
        const errorMessage = error.response?.data?.message || 'Network error. Please check your internet connection.';
        Alert.alert('Password Reset Failed', errorMessage);
        return rejectWithValue(errorMessage);
      }
      const errorMessage = error.response?.data?.message || 'Password reset request failed.';
      Alert.alert('Password Reset Failed', errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);
export const ResetPassword = createAsyncThunk<void, { email: string, resetKey: string, newPassword: string, setLoader: any, setMessage: any, setShowMessage: any, navigation: any }>(
  'user/resetPassword',
  async ({ email, resetKey, newPassword, setLoader, setMessage, setShowMessage, navigation }, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_URL}/reset`, { email, resetKey, newPassword });
      setMessage('1:Your password has been successfully reset.')
      setLoader(false)
      setShowMessage(true)
      setTimeout(() => {
        navigation.navigate(Screens.Login);

      }, 1000);

      // Alert.alert('Password Reset', 'Your password has been successfully reset.');
    } catch (error: any) {
      setLoader(false)

      if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
        setShowMessage(true);
        setMessage('2:Network error. Please check your internet connection.');
        return rejectWithValue('Network error');
      }
      const errorMessage = error.response?.data?.message || 'Password reset failed.';
      setMessage('2:' + errorMessage)
      setShowMessage(true)
      // Alert.alert('Password Reset Failed', errorMessage);
      return rejectWithValue(errorMessage);
    }
  }
);

// Initial state
const initialState: UserState = {
  user: null,
  token: null,
  isAuthenticated: false,
  status: 'idle',
  error: null,
  loading: true,  // Add loading state to handle token check
};

// Update the extraReducers to set loading state
const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      removeTokenFromStorage();
    },
    resetStatus: (state) => {
      state.status = 'idle';
      state.error = null;
    },
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
      state.isAuthenticated = true;
      state.loading = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Token Load Cases
      .addCase(loadTokenFromStorage.pending, (state) => {
        state.loading = true;
      })
      .addCase(loadTokenFromStorage.fulfilled, (state, action) => {
        state.token = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
      })
      .addCase(loadTokenFromStorage.rejected, (state, action) => {
        state.token = null;
        state.isAuthenticated = false;
        state.error = action.payload as string;
        state.loading = false;
      })
      // Handle Password Reset Request
      .addCase(requestPasswordReset.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(requestPasswordReset.fulfilled, (state) => {
        state.status = 'succeeded';
      })
      .addCase(requestPasswordReset.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      })
      // Handle Reset Password
      .addCase(ResetPassword.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(ResetPassword.fulfilled, (state) => {
        state.status = 'succeeded';
      })
      .addCase(ResetPassword.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload as string;
      });
  },

});



// Export actions and reducer
export const { logout, resetStatus, setToken } = userSlice.actions;
export default userSlice.reducer;
