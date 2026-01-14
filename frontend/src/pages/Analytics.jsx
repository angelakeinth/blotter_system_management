import { useState, useEffect } from 'react';
import axios from 'axios';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './Analytics.css';

const Analytics = () => {
  const [analytics, setAnalytics] = useState({
    statusDistribution: [],
    monthlyStatistics: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await axios.get('/api/cases/analytics');
      setAnalytics(response.data);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const COLORS = {
    Pending: '#f59e0b',
    Open: '#3b82f6',
    Closed: '#10b981'
  };

  const statusData = analytics.statusDistribution.map(item => ({
    name: item.status,
    value: parseInt(item.count),
    color: COLORS[item.status] || '#999'
  }));

  const monthlyData = analytics.monthlyStatistics.map(item => ({
    month: item.month,
    cases: parseInt(item.count)
  })).reverse();

  if (loading) {
    return <div className="loading">Loading analytics...</div>;
  }

  return (
    <div className="analytics-page">
      <div className="analytics-grid">
        <div className="chart-card">
          <h2>Case Status Distribution</h2>
          {statusData.length === 0 ? (
            <div className="no-data">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-card">
          <h2>Monthly Case Statistics</h2>
          {monthlyData.length === 0 ? (
            <div className="no-data">No data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="cases" fill="#1e3a8a" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="stats-summary">
        <h2>Summary</h2>
        <div className="summary-grid">
          {statusData.map((item) => (
            <div key={item.name} className="summary-item">
              <div className="summary-color" style={{ background: item.color }}></div>
              <div className="summary-info">
                <h3>{item.name}</h3>
                <p>{item.value} cases</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Analytics;

