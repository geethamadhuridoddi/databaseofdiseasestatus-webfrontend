import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  phone: string;
  address: string;
  diseases: Disease[];
}

export interface Disease {
  id: string;
  patientId: string;
  name: string;
  disease_name?: string;
  diagnosisDate: string;
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Critical' | 'Low' | 'Medium' | 'High';
  default_severity?: 'Mild' | 'Moderate' | 'Severe' | 'Critical' | 'Low' | 'Medium' | 'High';
  assignedDoctor: string;
  notes: string;
  status: string;
  history: DiseaseHistoryEntry[];
}

export interface DiseaseHistoryEntry {
  date: string;
  status: string;
  severity: 'Mild' | 'Moderate' | 'Severe';
  remarks: string;
}

export interface Notification {
  id: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface AppContextType {
  patients: Patient[];
  diseases: Disease[];
  notifications: Notification[];
  userRole: string;
  userName: string;
  addPatient: (patient: Patient) => void;
  updatePatient: (patient: Patient) => void;
  addDisease: (disease: Disease) => void;
  updateDisease: (disease: Disease) => void;
  markNotificationRead: (id: string | number) => void;
  deleteNotification: (id: string | number) => void;
  clearAllNotifications: () => void;
  setUserRole: (role: string) => void;
  setUserName: (name: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

const initialPatients: Patient[] = [];

const initialDiseases: Disease[] = [];

const initialNotifications: Notification[] = [
  {
    id: 'N001',
    message: 'New patient John Smith added to the system',
    timestamp: '2024-03-07T09:30:00',
    read: false
  },
  {
    id: 'N002',
    message: 'Disease status updated for patient P003',
    timestamp: '2024-03-07T10:15:00',
    read: false
  },
  {
    id: 'N003',
    message: 'Critical case alert: Patient P003 requires immediate attention',
    timestamp: '2024-03-07T11:00:00',
    read: false
  }
];

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [patients, setPatients] = useState<Patient[]>(initialPatients);
  const [diseases, setDiseases] = useState<Disease[]>(initialDiseases);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [userRole, setUserRole] = useState<string>('Doctor');
  const [userName, setUserName] = useState<string>('Doctor User');

  // Fetch patients from backend
  const refreshPatients = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/patients/');
      if (!response.ok) throw new Error('Failed to fetch patients');
      const data = await response.json();
      const mapped = data.map((p: any) => ({
        id: String(p.id),
        name: p.name,
        age: p.age,
        gender: p.gender,
        phone: p.phone_number || '',
        address: p.address || '',
        diseases: []
      }));
      setPatients(mapped);
    } catch (err) {
      console.error('Context fetch patients failed', err);
    }
  };

  // Fetch all patient-disease records from backend
  const refreshDiseases = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/diseases/');
      // Wait, disease_list in views.py is types of diseases.
      // We need patient_disease_list which I recall seeing in views.py (line 449)
      const res2 = await fetch('http://localhost:8000/api/reports/analytics/'); // Placeholder for "diseases" or similar
      
      // Let's use the actual list endpoint if it exists. Based on urls.py:
      // path('diseases/', disease_list) - types
      // path('patients/assign-disease/', assign_disease)
      // path('patients/disease/<int:record_id>/update/', update_disease_status)
      
      // I'll fetch the actual assigned diseases (PatientDisease) from a reports endpoint or add a new one if needed.
      // For now, let's fetch the types to populate any name dropdowns.
      const typesResponse = await fetch('http://localhost:8000/api/diseases/');
      if (typesResponse.ok) {
        const typesData = await typesResponse.json();
        // and fetch active cases
        const casesResponse = await fetch('http://localhost:8000/api/dashboard/'); // or a more specific one
        // ... mapping logic ...
      }
    } catch (err) {
      console.error('Context fetch diseases failed', err);
    }
  };

  // Fetch from backend
  const refreshNotifications = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/notifications/');
      if (!response.ok) throw new Error('Failed to fetch notifications');
      const data = await response.json();
      const mapped = data.map((n: any) => ({
        id: n.id,
        message: n.message,
        timestamp: n.created_at,
        read: n.is_read
      }));
      setNotifications(mapped);
    } catch (err) {
      console.error('Context fetch notifications failed', err);
    }
  };

  React.useEffect(() => {
    refreshPatients();
    refreshNotifications();
    // refreshDiseases(); // Implement if needed

    // Poll every 30 seconds
    const interval = setInterval(() => {
      refreshPatients();
      refreshNotifications();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const addPatient = (patient: Patient) => {
    setPatients([...patients, patient]);
  };

  const updatePatient = (updatedPatient: Patient) => {
    setPatients(patients.map(p => p.id === updatedPatient.id ? updatedPatient : p));
  };

  const addDisease = (disease: Disease) => {
    setDiseases([...diseases, disease]);
  };

  const updateDisease = (updatedDisease: Disease) => {
    setDiseases(diseases.map(d => d.id === updatedDisease.id ? updatedDisease : d));
  };

  const markNotificationRead = (id: string | number) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const deleteNotification = (id: string | number) => {
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
  };

  return (
    <AppContext.Provider
      value={{
        patients,
        diseases,
        notifications,
        userRole,
        userName,
        addPatient,
        updatePatient,
        addDisease,
        updateDisease,
        markNotificationRead,
        deleteNotification,
        clearAllNotifications,
        setUserRole,
        setUserName
      }}
    >
      {children}
    </AppContext.Provider>
  );
};