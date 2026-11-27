import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

const initialState = {
  user: null,
  token: localStorage.getItem('ss_token'),
  loading: true,
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'AUTH_SUCCESS':
      return {
        user: action.payload.user,
        token: action.payload.token ?? state.token,
        loading: false,
      };
    case 'UPDATE_USER':
      return { ...state, user: action.payload };
    case 'LOGOUT':
      return { user: null, token: null, loading: false };
    case 'FINISH_LOADING':
      return { ...state, loading: false };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    const restore = async () => {
      const stored = localStorage.getItem('ss_token');
      if (!stored) {
        dispatch({ type: 'FINISH_LOADING' });
        return;
      }
      try {
        const res = await authAPI.getMe();
        dispatch({ type: 'AUTH_SUCCESS', payload: { user: res.user, token: stored } });
      } catch {
        localStorage.removeItem('ss_token');
        dispatch({ type: 'LOGOUT' });
      }
    };
    restore();
  }, []);

  const login = useCallback(async (email, password) => {
    const res = await authAPI.login({ email, password });
    localStorage.setItem('ss_token', res.token);
    dispatch({ type: 'AUTH_SUCCESS', payload: { user: res.user, token: res.token } });
    return res;
  }, []);

  const register = useCallback(async (name, email, password, phone) => {
    const res = await authAPI.register({ name, email, password, phone });
    localStorage.setItem('ss_token', res.token);
    dispatch({ type: 'AUTH_SUCCESS', payload: { user: res.user, token: res.token } });
    return res;
  }, []);

  const updateUser = useCallback((updatedUser) => {
    dispatch({ type: 'UPDATE_USER', payload: updatedUser });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('ss_token');
    dispatch({ type: 'LOGOUT' });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: state.user,
        token: state.token,
        loading: state.loading,
        login,
        register,
        updateUser,
        logout,
        isAdmin: state.user?.role === 'admin',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
