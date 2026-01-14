import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FiFileText, FiClock, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import './Dashboard.css';

const Dashboard = () => {
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    open: 0,
    closed: 0,
    recentCases: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get('/api/cases/dashboard/stats');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending':
        return <FiClock className="status-icon pending" />;
      case 'Open':
        return <FiFileText className="status-icon open" />;
      case 'Closed':
        return <FiCheckCircle className="status-icon closed" />;
      default:
        return <FiXCircle />;
    }
  };

  const getStatusClass = (status) => {
    return status.toLowerCase();
  };

  if (loading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  return (
    <div className="dashboard">
      <div className="stats-grid">
        <div className="stat-card total">
          <div className="stat-icon">
            <FiFileText />
          </div>
          <div className="stat-info">
            <h3>Total Cases</h3>
            <p className="stat-number">{stats.total}</p>
          </div>
        </div>
        <div className="stat-card pending">
          <div className="stat-icon">
            <FiClock />
          </div>
          <div className="stat-info">
            <h3>Pending</h3>
            <p className="stat-number">{stats.pending}</p>
          </div>
        </div>
        <div className="stat-card open">
          <div className="stat-icon">
            <FiFileText />
          </div>
          <div className="stat-info">
            <h3>Open</h3>
            <p className="stat-number">{stats.open}</p>
          </div>
        </div>
        <div className="stat-card closed">
          <div className="stat-icon">
            <FiCheckCircle />
          </div>
          <div className="stat-info">
            <h3>Closed</h3>
            <p className="stat-number">{stats.closed}</p>
          </div>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="recent-cases">
          <h2>Recent Cases</h2>
          {stats.recentCases.length === 0 ? (
            <p className="no-data">No cases yet</p>
          ) : (
            <div className="cases-list">
              {stats.recentCases.map((caseItem) => (
                <Link
                  key={caseItem.id}
                  to={`/cases/${caseItem.id}`}
                  className="case-item"
                >
                  <div className="case-header">
                    <span className="case-number">{caseItem.case_number}</span>
                    <span className={`case-status ${getStatusClass(caseItem.status)}`}>
                      {getStatusIcon(caseItem.status)}
                      {caseItem.status}
                    </span>
                  </div>
                  <div className="case-details">
                    <p><strong>Complainant:</strong> {caseItem.complainant_name}</p>
                    <p><strong>Respondent:</strong> {caseItem.respondent_name}</p>
                    <p className="case-date">
                      {new Date(caseItem.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
