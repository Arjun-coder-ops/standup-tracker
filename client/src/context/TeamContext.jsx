import { createContext, useContext, useState, useEffect } from 'react';
import api from '../utils/api';
import { useAuth } from './AuthContext';

const TeamContext = createContext(null);

export const TeamProvider = ({ children }) => {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [activeTeam, setActiveTeam] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchTeams = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data } = await api.get('/teams');
      setTeams(data.teams);
      if (data.teams.length > 0 && !activeTeam) {
        const saved = localStorage.getItem('activeTeamId');
        const found = saved && data.teams.find(t => t._id === saved);
        setActiveTeam(found || data.teams[0]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTeams(); }, [user]);

  const switchTeam = (team) => {
    setActiveTeam(team);
    localStorage.setItem('activeTeamId', team._id);
  };

  const addTeam = (team) => {
    setTeams(prev => [...prev, team]);
    setActiveTeam(team);
    localStorage.setItem('activeTeamId', team._id);
  };

  const updateActiveTeam = (updated) => {
    setTeams(prev => prev.map(t => t._id === updated._id ? updated : t));
    setActiveTeam(updated);
  };

  return (
    <TeamContext.Provider value={{ teams, activeTeam, loading, fetchTeams, switchTeam, addTeam, updateActiveTeam }}>
      {children}
    </TeamContext.Provider>
  );
};

export const useTeam = () => useContext(TeamContext);
