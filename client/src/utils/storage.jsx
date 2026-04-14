// src/utils/storage.js
// Helper functions for localStorage

export const storage = {
  // Teams
  getTeams: () => {
    const data = localStorage.getItem('teams');
    return data ? JSON.parse(data) : [];
  },
  
  saveTeams: (teams) => {
    localStorage.setItem('teams', JSON.stringify(teams));
  },
  
  addTeam: (team) => {
    const teams = storage.getTeams();
    teams.push(team);
    storage.saveTeams(teams);
    return team;
  },
  
  deleteTeam: (teamId) => {
    const teams = storage.getTeams();
    const filtered = teams.filter(t => t.id !== teamId);
    storage.saveTeams(filtered);
  },

  // Matches
  getMatches: () => {
    const data = localStorage.getItem('matches');
    return data ? JSON.parse(data) : [];
  },
  
  saveMatches: (matches) => {
    localStorage.setItem('matches', JSON.stringify(matches));
  }
};