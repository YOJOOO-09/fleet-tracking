import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Leaderboard.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001';

const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [myStats, setMyStats] = useState(null);
  const [period, setPeriod] = useState('all');
  const [loading, setLoading] = useState(true);
  const [achievements, setAchievements] = useState([]);
  
  useEffect(() => {
    fetchLeaderboard();
    fetchMyStats();
    fetchAchievements();
  }, [period]);
  
  const fetchLeaderboard = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_URL}/api/gamification/leaderboard?period=${period}&limit=20`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setLeaderboard(response.data.leaderboard);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const fetchMyStats = async () => {
    try {
      const token = localStorage.getItem('token');
      const userId = JSON.parse(localStorage.getItem('user'))?.id;
      
      if (!userId) return;
      
      const response = await axios.get(
        `${API_URL}/api/gamification/leaderboard/driver/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setMyStats(response.data.stats);
      }
    } catch (error) {
      console.error('Error fetching my stats:', error);
    }
  };
  
  const fetchAchievements = async () => {
    try {
      const token = localStorage.getItem('token');
      const userId = JSON.parse(localStorage.getItem('user'))?.id;
      
      if (!userId) return;
      
      const response = await axios.get(
        `${API_URL}/api/gamification/achievements/driver/${userId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      if (response.data.success) {
        setAchievements(response.data.achievements);
      }
    } catch (error) {
      console.error('Error fetching achievements:', error);
    }
  };
  
  const getRankEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };
  
  const getPointsLabel = () => {
    if (period === 'weekly') return 'Weekly Points';
    if (period === 'monthly') return 'Monthly Points';
    return 'Total Points';
  };
  
  const getPoints = (driver) => {
    if (period === 'weekly') return driver.weekly_points;
    if (period === 'monthly') return driver.monthly_points;
    return driver.total_points;
  };
  
  return (
    <div className="leaderboard-container">
      <div className="leaderboard-header">
        <h2>🏆 Leaderboard</h2>
        <div className="period-selector">
          <button
            className={period === 'all' ? 'active' : ''}
            onClick={() => setPeriod('all')}
          >
            All Time
          </button>
          <button
            className={period === 'monthly' ? 'active' : ''}
            onClick={() => setPeriod('monthly')}
          >
            Monthly
          </button>
          <button
            className={period === 'weekly' ? 'active' : ''}
            onClick={() => setPeriod('weekly')}
          >
            Weekly
          </button>
        </div>
      </div>
      
      {myStats && (
        <div className="my-stats-card">
          <div className="stat">
            <div className="stat-label">Your Rank</div>
            <div className="stat-value">
              {period === 'weekly' ? getRankEmoji(myStats.weekly_rank) :
               period === 'monthly' ? getRankEmoji(myStats.monthly_rank) :
               getRankEmoji(myStats.global_rank)}
            </div>
          </div>
          <div className="stat">
            <div className="stat-label">{getPointsLabel()}</div>
            <div className="stat-value">{getPoints(myStats)}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Deliveries</div>
            <div className="stat-value">{myStats.total_deliveries}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Rating</div>
            <div className="stat-value">⭐ {myStats.rating}</div>
          </div>
          <div className="stat">
            <div className="stat-label">Streak</div>
            <div className="stat-value">🔥 {myStats.streak_days} days</div>
          </div>
        </div>
      )}
      
      {achievements.length > 0 && (
        <div className="achievements-section">
          <h3>🎯 Recent Achievements</h3>
          <div className="achievements-grid">
            {achievements.slice(0, 6).map((ach) => (
              <div key={ach.id} className="achievement-badge">
                <span className="achievement-icon">{ach.icon}</span>
                <div className="achievement-name">{ach.achievement_name}</div>
                <div className="achievement-points">+{ach.points} pts</div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      <div className="leaderboard-list">
        {loading ? (
          <div className="loading">Loading leaderboard...</div>
        ) : leaderboard.length === 0 ? (
          <div className="no-data">No drivers on the leaderboard yet</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Rank</th>
                <th>Driver</th>
                <th>{getPointsLabel()}</th>
                <th>Deliveries</th>
                <th>Rating</th>
                <th>Streak</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((driver, index) => (
                <tr 
                  key={driver.driver_id}
                  className={myStats && driver.driver_id === myStats.driver_id ? 'my-row' : ''}
                >
                  <td className="rank-cell">{getRankEmoji(index + 1)}</td>
                  <td className="driver-cell">
                    <div className="driver-name">{driver.name}</div>
                    {driver.perfect_deliveries > 0 && (
                      <span className="perfect-badge">✨ {driver.perfect_deliveries} perfect</span>
                    )}
                  </td>
                  <td className="points-cell">{getPoints(driver).toLocaleString()}</td>
                  <td>{driver.total_deliveries}</td>
                  <td>⭐ {driver.rating}</td>
                  <td>{driver.streak_days > 0 ? `🔥 ${driver.streak_days}` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Leaderboard;
