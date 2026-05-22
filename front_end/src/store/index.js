import { create } from 'zustand';

// Helper to safely get from localStorage
const getStoredToken = () => {
  try {
    return localStorage?.getItem('token') || null;
  } catch {
    return null;
  }
};

const getStoredUser = () => {
  try {
    const user = localStorage?.getItem('user');
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

export const useAuthStore = create((set) => ({
  token: getStoredToken(),
  user: getStoredUser(),
  setAuth: (token, user) => {
    try {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    } catch {
      console.error('Failed to save to localStorage');
    }
    set({ token, user });
  },
  logout: () => {
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } catch {
      console.error('Failed to remove from localStorage');
    }
    set({ token: null, user: null });
  }
}));

export const usePlantStore = create((set) => ({
  plants: [],
  selectedPlant: null,
  setPlants: (plants) => set({ plants }),
  setSelectedPlant: (plant) => set({ selectedPlant: plant }),
  addPlant: (plant) => set((state) => ({ plants: [...state.plants, plant] })),
  updatePlant: (plantId, updatedPlant) => set((state) => ({
    plants: state.plants.map(p => p._id === plantId ? updatedPlant : p),
    selectedPlant: state.selectedPlant?._id === plantId ? updatedPlant : state.selectedPlant
  })),
  removePlant: (plantId) => set((state) => ({
    plants: state.plants.filter(p => p._id !== plantId),
    selectedPlant: state.selectedPlant?._id === plantId ? null : state.selectedPlant
  }))
}));

export const useAlertStore = create((set) => ({
  alerts: [],
  unreadCount: 0,
  setAlerts: (alerts) => set({ 
    alerts,
    unreadCount: alerts.filter(a => !a.isRead).length
  }),
  markAsRead: (alertId) => set((state) => ({
    alerts: state.alerts.map(a => a._id === alertId ? { ...a, isRead: true } : a),
    unreadCount: Math.max(0, state.unreadCount - 1)
  })),
  removeAlert: (alertId) => set((state) => ({
    alerts: state.alerts.filter(a => a._id !== alertId)
  }))
}));

export const useActionStore = create((set) => ({
  actions: [],
  setActions: (actions) => set({ actions }),
  completeAction: (actionId) => set((state) => ({
    actions: state.actions.map(a => a._id === actionId ? { ...a, isCompleted: true } : a)
  })),
  removeAction: (actionId) => set((state) => ({
    actions: state.actions.filter(a => a._id !== actionId)
  }))
}));

export const useSystemActionStore = create((set) => ({
  systemActions: [],
  setSystemActions: (actions) => set({ systemActions: actions }),
  addSystemAction: (action) => set((state) => ({
    systemActions: [action, ...state.systemActions]
  }))
}));

export const useUIStore = create((set) => ({
  loading: false,
  error: null,
  success: null,
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setSuccess: (success) => set({ success }),
  clearMessages: () => set({ error: null, success: null })
}));
